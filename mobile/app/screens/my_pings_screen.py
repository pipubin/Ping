"""My pings screen (stub)."""

from kivy.uix.boxlayout import BoxLayout
from kivy.uix.button import Button
from kivy.uix.label import Label


class MyPingsScreen(BoxLayout):
    """Screen showing user's pings (stub for Stage 1)."""
    
    def __init__(self, app_instance, **kwargs):
        super().__init__(**kwargs)
        self.app = app_instance
        self.orientation = "vertical"
        self.padding = 20
        self.spacing = 10
        
        self.setup_ui()
    
    def setup_ui(self):
        """Setup the my pings UI."""
        # Title
        title = Label(
            text="My Pings",
            size_hint_y=None,
            height=50,
            font_size=20
        )
        self.add_widget(title)
        
        # Placeholder content
        content = Label(
            text="This screen will show your created pings.\n\nComing in Stage 2!",
            halign="center"
        )
        self.add_widget(content)
        
        # Back button
        back_btn = Button(
            text="Back to Map",
            size_hint_y=None,
            height=50
        )
        back_btn.bind(on_press=self.go_back)
        self.add_widget(back_btn)
    
    def go_back(self, instance):
        """Go back to map screen."""
        self.app.switch_to_map()
