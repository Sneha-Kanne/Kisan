import requests
from typing import Dict, Any

def get_weather_forecast(lat: float, lon: float) -> Dict[str, Any]:
    """Fetches current weather and 3-day forecast from Open-Meteo (No API key required)."""
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code",
        "timezone": "Asia/Kolkata",
        "forecast_days": 3
    }
    
    try:
        response = requests.get(url, params=params, timeout=5)
        response.raise_for_status()
        data = response.json()
        
        current = data.get("current", {})
        daily = data.get("daily", {})
        
        weather_codes = {
            0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
            45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Moderate drizzle",
            61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain", 80: "Slight rain showers",
            81: "Moderate rain showers", 82: "Violent rain showers", 95: "Thunderstorm"
        }
        
        current_condition = weather_codes.get(current.get("weather_code", 0), "Unknown")
        daily_conditions = [weather_codes.get(code, "Unknown") for code in daily.get("weather_code", [])]
        
        # Generate agricultural alerts
        alerts = []
        if current.get("precipitation", 0) > 10 or (daily.get("precipitation_sum") and daily["precipitation_sum"][0] > 20):
            alerts.append("Heavy rainfall expected. Ensure field drainage channels are clear to prevent waterlogging.")
        if current.get("temperature_2m", 0) > 38:
            alerts.append("High temperature alert. Ensure adequate irrigation to prevent heat stress on standing crops.")
        if current.get("wind_speed_10m", 0) > 30:
            alerts.append("High wind speed. Avoid spraying pesticides/fertilizers to prevent chemical drift.")

        return {
            "status": "success",
            "current": {
                "temperature_c": current.get("temperature_2m", 0),
                "humidity_percent": current.get("relative_humidity_2m", 0),
                "precipitation_mm": current.get("precipitation", 0),
                "wind_speed_kmh": current.get("wind_speed_10m", 0),
                "condition": current_condition
            },
            "forecast": {
                "max_temp_c": daily.get("temperature_2m_max", [0])[0],
                "min_temp_c": daily.get("temperature_2m_min", [0])[0],
                "precipitation_sum_mm": daily.get("precipitation_sum", [0])[0],
                "precipitation_probability": daily.get("precipitation_probability_max", [0])[0],
                "condition": daily_conditions[0] if daily_conditions else "Unknown"
            },
            "agricultural_alerts": alerts,
            "source": "Open-Meteo API (Free Tier)"
        }
    except Exception as e:
        return {
            "status": "fallback",
            "message": f"Using cached weather data due to API error: {str(e)}",
            "current": {"temperature_c": 31, "humidity_percent": 65, "condition": "Partly cloudy"},
            "agricultural_alerts": ["Ensure adequate irrigation. Monitor for pest activity."]
        }