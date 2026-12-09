# ✈️ TripMate AI – Multi-Agent Travel Planner

TripMate AI is an AI-powered travel planning application that helps users plan trips through natural-language requests. It uses a multi-agent architecture to simplify travel research and generate personalised travel plans.

Instead of searching across multiple platforms, users can get travel-related information and itinerary suggestions in one place.

## 🌟 Features

- **AI-Powered Travel Planning:** Generate travel plans using natural-language prompts.
- **Multi-Agent Architecture:** Uses specialised AI agents to handle different travel-planning tasks.
- **Flight Information:** Retrieve flight-related information.
- **Hotel & Travel Search:** Search for travel and accommodation information.
- **Train Information:** Access train-related information.
- **Destination Images:** Display destination photos.
- **Location Support:** Geocode destinations for location-related information.
- **Responsive UI:** User-friendly interface for different screen sizes.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- JavaScript

### Backend
- Python
- FastAPI
- LangChain
- LangGraph

### Database
- MySQL

### APIs & Integrations
- Groq API – LLM inference
- Tavily API – Web search
- RailRadar API - Train information
- AviationStack API – Flight information
- External services for destination images and location data

## 🔄 How It Works

1. User enters a travel request through the frontend.
2. The backend receives and processes the request.
3. LangGraph coordinates the specialised agents.
4. Agents collect relevant travel information using integrated tools.
5. The system generates a travel plan and returns the response to the frontend.

## 🎯 Project Objective

The main objective of TripMate AI is to make travel planning easier, faster, and more organised by combining AI reasoning, specialised agents, and external travel information services.

## 🚀 Future Enhancements

- Flight and hotel booking integration.
- Live price tracking and notifications.
- Weather-based travel recommendations.
- Interactive maps and route visualisation.
- Multilingual and voice-based travel assistance.
- PDF export of travel itineraries.
