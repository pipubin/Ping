#!/usr/bin/env python3
"""
Quick test script for Ping API
"""
import asyncio
import httpx

async def test_ping_api():
    base_url = "http://127.0.0.1:8000/api/v1"
    
    async with httpx.AsyncClient() as client:
        # Test health
        print("🏥 Testing health endpoint...")
        try:
            response = await client.get(f"{base_url}/health")
            print(f"Health: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"Health failed: {e}")
            return
        
        # Test registration
        print("\n👤 Testing registration...")
        user_data = {
            "email": "ping_test@example.com",
            "password": "testpassword123"
        }
        try:
            response = await client.post(f"{base_url}/auth/register", json=user_data)
            print(f"Register: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"Register failed: {e}")
        
        # Test login
        print("\n🔑 Testing login...")
        try:
            response = await client.post(f"{base_url}/auth/login", json=user_data)
            if response.status_code == 200:
                data = response.json()
                token = data.get("access_token")
                print(f"Login successful! Token: {token[:20]}...")
                
                # Test creating ping
                print("\n📍 Testing ping creation...")
                headers = {"Authorization": f"Bearer {token}"}
                ping_data = {
                    "message": "Нужна помощь с переездом",
                    "lat": 46.4825,
                    "lon": 30.7233,
                    "visibility": "public"
                }
                
                response = await client.post(f"{base_url}/pings", json=ping_data, headers=headers)
                print(f"Create ping: {response.status_code} - {response.text}")
                
                if response.status_code == 200:
                    ping = response.json()
                    ping_id = ping.get("id")
                    
                    # Test getting pings in bbox
                    print("\n🗺️ Testing bbox ping query...")
                    bbox_params = {
                        "min_lat": 46.4,
                        "min_lon": 30.6,
                        "max_lat": 46.5,
                        "max_lon": 30.8
                    }
                    response = await client.get(f"{base_url}/pings", params=bbox_params)
                    print(f"Bbox pings: {response.status_code} - Found {len(response.json())} pings")
                    
                    # Test getting my pings
                    print("\n📌 Testing my pings...")
                    response = await client.get(f"{base_url}/pings/mine", headers=headers)
                    print(f"My pings: {response.status_code} - Found {len(response.json())} pings")
                    
            else:
                print(f"Login failed: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"Login failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_ping_api())
