"""Main mobile app entry point."""

import os
from kivy.app import App
from kivy.uix.screenmanager import ScreenManager, Screen

from app.api_client import APIClient
from app.screens.auth_screen import AuthScreen
from app.screens.map_screen import MapScreen
from app.screens.create_ping_screen import CreatePingScreen
from app.screens.my_pings_screen import MyPingsScreen


class PingApp(App):
    """Main Ping mobile application."""
    
    def build(self):
        """Build the app UI."""
        self.title = "Ping"
        
        # Initialize API client
        self.api_client = APIClient()
        
        # Create screen manager
        self.screen_manager = ScreenManager()
        
        # Create screens
        self.auth_screen = Screen(name="auth")
        self.map_screen = Screen(name="map")
        self.create_ping_screen = Screen(name="create_ping")
        self.my_pings_screen = Screen(name="my_pings")
        
        # Add screens to manager
        self.screen_manager.add_widget(self.auth_screen)
        self.screen_manager.add_widget(self.map_screen)
        self.screen_manager.add_widget(self.create_ping_screen)
        self.screen_manager.add_widget(self.my_pings_screen)
        
        # Initialize screens
        self.init_screens()
        
        # Check if user is already authenticated
        if self.api_client.is_authenticated():
            self.switch_to_main()
        else:
            self.switch_to_auth()
        
        return self.screen_manager
    
    def init_screens(self):
        """Initialize screen contents."""
        self.auth_screen.add_widget(AuthScreen(self))
        self.map_screen.add_widget(MapScreen(self))
        self.create_ping_screen.add_widget(CreatePingScreen(self))
        self.my_pings_screen.add_widget(MyPingsScreen(self))
    
    def switch_to_auth(self):
        """Switch to authentication screen."""
        self.screen_manager.current = "auth"
    
    def switch_to_main(self):
        """Switch to main map screen."""
        self.screen_manager.current = "map"
    
    def switch_to_map(self):
        """Switch to map screen."""
        self.screen_manager.current = "map"
    
    def switch_to_create_ping(self):
        """Switch to create ping screen."""
        self.screen_manager.current = "create_ping"
    
    def switch_to_my_pings(self):
        """Switch to my pings screen."""
        self.screen_manager.current = "my_pings"


if __name__ == "__main__":
    PingApp().run()
