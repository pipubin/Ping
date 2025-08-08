"""Map screen with WebView."""

from kivy.uix.boxlayout import BoxLayout
from kivy.uix.button import Button
from kivy.uix.label import Label
# Note: WebView requires garden.webview package
# from kivy.garden.webview import WebView
# For now, we'll use a placeholder widget
from kivy.uix.label import Label as WebView
from kivy.clock import Clock

from app.api_client import APIClient
from app.config import DEFAULT_LAT, DEFAULT_LON


class MapScreen(BoxLayout):
    """Map screen with Leaflet WebView."""
    
    def __init__(self, app_instance, **kwargs):
        super().__init__(**kwargs)
        self.app = app_instance
        self.api_client = APIClient()
        self.orientation = "vertical"
        self.spacing = 5
        
        self.setup_ui()
        Clock.schedule_once(self.load_wallet_info, 0.5)
    
    def setup_ui(self):
        """Setup the map UI."""
        # Top bar with wallet info and logout
        top_bar = BoxLayout(
            size_hint_y=None,
            height=50,
            padding=10,
            spacing=10
        )
        
        self.wallet_label = Label(
            text="Balance: Loading...",
            size_hint_x=0.7
        )
        top_bar.add_widget(self.wallet_label)
        
        logout_btn = Button(
            text="Logout",
            size_hint_x=0.3
        )
        logout_btn.bind(on_press=self.logout)
        top_bar.add_widget(logout_btn)
        
        self.add_widget(top_bar)
        
        # Map WebView (placeholder for Stage 1)
        self.webview = WebView(
            text="MAP PLACEHOLDER\n\nIn production, this would show:\n- OpenStreetMap with Leaflet\n- Current location marker\n- Nearby ping markers\n- Interactive map controls\n\nFor now, use the buttons below to interact with the app.",
            halign="center",
            valign="middle"
        )
        self.add_widget(self.webview)
        
        # Bottom buttons
        bottom_bar = BoxLayout(
            size_hint_y=None,
            height=60,
            padding=10,
            spacing=10
        )
        
        create_ping_btn = Button(text="Create Ping")
        create_ping_btn.bind(on_press=self.show_create_ping)
        bottom_bar.add_widget(create_ping_btn)
        
        my_pings_btn = Button(text="My Pings")
        my_pings_btn.bind(on_press=self.show_my_pings)
        bottom_bar.add_widget(my_pings_btn)
        
        refresh_btn = Button(text="Refresh Map")
        refresh_btn.bind(on_press=self.refresh_map)
        bottom_bar.add_widget(refresh_btn)
        
        self.add_widget(bottom_bar)
    
    def load_wallet_info(self, dt):
        """Load wallet information."""
        wallet_info = self.api_client.get_wallet()
        if wallet_info:
            balance = wallet_info.get("balance", "0.00")
            self.wallet_label.text = f"Balance: {balance} Ping Coins"
        else:
            self.wallet_label.text = "Balance: Error loading"
    
    def refresh_map(self, instance):
        """Refresh the map and load nearby pings."""
        # Get nearby pings and update map
        pings = self.api_client.get_nearby_pings(DEFAULT_LAT, DEFAULT_LON)
        
        if pings:
            # In a real implementation, you would update the map markers here
            # For now, just show a simple count
            print(f"Found {len(pings)} nearby pings")
    
    def show_create_ping(self, instance):
        """Switch to create ping screen."""
        self.app.switch_to_create_ping()
    
    def show_my_pings(self, instance):
        """Switch to my pings screen."""
        self.app.switch_to_my_pings()
    
    def logout(self, instance):
        """Logout user."""
        self.api_client.logout()
        self.app.switch_to_auth()
