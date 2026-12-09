import os
import certifi
from dotenv import load_dotenv

load_dotenv()

os.environ["SSL_CERT_FILE"] = certifi.where()
os.environ["REQUESTS_CA_BUNDLE"] = certifi.where()

from typing import TypedDict, Annotated
import operator
import threading
import uuid
import time

import pymysql

from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.mysql.pymysql import PyMySQLSaver
from langchain_core.messages import (
    AnyMessage,
    HumanMessage,
    AIMessage,
    SystemMessage,
)
from langchain_groq import ChatGroq
from tools.tavily_tool import tavily_search
from tools.flight_tool import search_flights
from tools.train_tool import lookup_trains
from db import conn_params


GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY is missing. Please add it to your .env file.")


# =========================
# LLM
# =========================

GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

llm = ChatGroq(
    model=GROQ_MODEL,
    api_key=GROQ_API_KEY,
    max_tokens=3000,
)


def trim(text, max_chars):
    """Keep prompts small so we stay under the Groq TPM limit."""
    text = str(text or "")
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "\n...(trimmed)"


def safe_invoke(messages, retries=2):
    """Retry after a pause if Groq's per-minute limit (429) is hit."""
    for attempt in range(retries + 1):
        try:
            return llm.invoke(messages)
        except Exception as e:
            msg = str(e)
            is_rate_limit = ("429" in msg or "rate_limit" in msg) and "413" not in msg
            if is_rate_limit and attempt < retries:
                time.sleep(20)
                continue
            raise


# =========================
# State
# =========================

class TravelState(TypedDict):
    messages: Annotated[list[AnyMessage], operator.add]
    user_query: str
    flight_results: str
    train_results: str
    train_data: dict
    hotel_results: str
    itinerary: str
    llm_calls: int


# =========================
# Flight Agent
# =========================

def flight_agent(state: TravelState):
    query = state["user_query"]
    flight_data = search_flights(query)

    return {
        "flight_results": flight_data,
        "messages": [
            AIMessage(content="Flight results fetched.")
        ],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =========================
# Train Agent (Indian Railways, RailRadar)
# =========================

def train_agent(state: TravelState):
    query = state["user_query"]
    # text is "" and data is None when the trip is not an Indian rail route
    train_text, train_data = lookup_trains(query)

    return {
        "train_results": train_text,
        "train_data": train_data or {},
        "messages": [
            AIMessage(content="Train results fetched.")
        ],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =========================
# Hotel Agent
# =========================

def hotel_agent(state: TravelState):
    query = f"Best hotels for {state['user_query']}"
    hotel_results = tavily_search(query)

    return {
        "hotel_results": hotel_results,
        "messages": [
            AIMessage(content="Hotel information fetched.")
        ],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =========================
# Itinerary Agent
# =========================

def itinerary_agent(state: TravelState):
    train_block = (
        f"\nTrain Results:\n{trim(state['train_results'], 2000)}\n"
        if state.get("train_results") else ""
    )

    prompt = f"""
Create a complete travel itinerary.

User Query:
{state['user_query']}

Flight Results:
{trim(state['flight_results'], 2500)}
{train_block}
Hotel Results:
{trim(state['hotel_results'], 2500)}

Make the itinerary practical, budget-aware, and easy to follow.
"""

    response = safe_invoke([
        SystemMessage(content="You are an expert travel planner."),
        HumanMessage(content=prompt)
    ])

    return {
        "itinerary": response.content,
        "messages": [response],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =========================
# Final Response Agent
# =========================

def final_agent(state: TravelState):
    has_trains = bool(state.get("train_results"))

    sections = ["Trip Summary", "Flight Information"]
    if has_trains:
        sections.append("Train Information")
    sections += ["Hotel Suggestions", "Day-by-Day Itinerary", "Estimated Budget", "Final Recommendations"]
    section_list = "\n".join(f"{i}. {s}" for i, s in enumerate(sections, 1))

    train_block = (
        f"\nTrains:\n{trim(state['train_results'], 1500)}\n" if has_trains else ""
    )

    final_prompt = f"""
Generate the final travel response for the user.

User Request:
{state['user_query']}

Flights:
{trim(state['flight_results'], 1500)}
{train_block}
Hotels:
{trim(state['hotel_results'], 1500)}

Itinerary:
{trim(state['itinerary'], 6000)}

Format the final answer beautifully using these sections:

{section_list}

Important:
- Be clear and practical.
- Mention that live flight API may not provide ticket prices if pricing is unavailable.
- Use markdown level-2 headings exactly like "## Trip Summary" (no numbers, no bold) for each section.
- Inside "Day-by-Day Itinerary" use a level-3 heading for every day, like "### Day 1: Arrival and old town".
- Keep the response useful for real travel planning.
"""
    if has_trains:
        final_prompt += (
            "- In \"Train Information\" list the trains from the Trains data above "
            "(number, name, departure, arrival, duration, running days). "
            "Do not invent fares or seat availability.\n"
        )

    response = safe_invoke([
        SystemMessage(content="You are a professional AI travel booking assistant."),
        HumanMessage(content=final_prompt)
    ])

    return {
        "messages": [response],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =========================
# Build Graph
# =========================

graph = StateGraph(TravelState)

graph.add_node("flight_agent", flight_agent)
graph.add_node("train_agent", train_agent)
graph.add_node("hotel_agent", hotel_agent)
graph.add_node("itinerary_agent", itinerary_agent)
graph.add_node("final_agent", final_agent)

graph.add_edge(START, "flight_agent")
graph.add_edge("flight_agent", "train_agent")
graph.add_edge("train_agent", "hotel_agent")
graph.add_edge("hotel_agent", "itinerary_agent")
graph.add_edge("itinerary_agent", "final_agent")
graph.add_edge("final_agent", END)


# =========================
# MySQL Checkpointer
# =========================
# One shared connection -> requests are serialized with a lock (see run_travel_agent).

_conn = pymysql.connect(**conn_params(), autocommit=True)

checkpointer = PyMySQLSaver(_conn)
checkpointer.setup()   # creates the checkpoint tables the first time

travel_graph = graph.compile(checkpointer=checkpointer)

_run_lock = threading.Lock()


# =========================
# Function for FastAPI
# =========================

def run_travel_agent(user_input: str, thread_id: str | None = None):
    if not thread_id:
        thread_id = f"user_{uuid.uuid4().hex}"

    config = {
        "configurable": {
            "thread_id": thread_id
        }
    }

    with _run_lock:
        # Reconnect if MySQL closed an idle connection.
        _conn.ping(reconnect=True)

        result = travel_graph.invoke(
            {
                "messages": [
                    HumanMessage(content=user_input)
                ],
                "user_query": user_input,
                "flight_results": "",
                "train_results": "",
                "train_data": {},
                "hotel_results": "",
                "itinerary": "",
                "llm_calls": 0
            },
            config=config
        )

    final_answer = result["messages"][-1].content

    return {
        "thread_id": thread_id,
        "answer": final_answer,
        "flight_results": result.get("flight_results", ""),
        "train_results": result.get("train_results", ""),
        "train_data": result.get("train_data") or None,
        "hotel_results": result.get("hotel_results", ""),
        "itinerary": result.get("itinerary", ""),
        "llm_calls": result.get("llm_calls", 0),
    }