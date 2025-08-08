"""Authentication screen."""

from kivy.uix.boxlayout import BoxLayout
from kivy.uix.button import Button
from kivy.uix.label import Label
from kivy.uix.textinput import TextInput
from kivy.uix.popup import Popup

from app.api_client import APIClient


class AuthScreen(BoxLayout):
    """Authentication screen for login/register."""
    
    def __init__(self, app_instance, **kwargs):
        super().__init__(**kwargs)
        self.app = app_instance
        self.api_client = APIClient()
        self.orientation = "vertical"
        self.padding = 20
        self.spacing = 10
        
        self.setup_ui()
    
    def setup_ui(self):
        """Setup the authentication UI."""
        # Title
        title = Label(
            text="Ping - Welcome",
            size_hint_y=None,
            height=50,
            font_size=24
        )
        self.add_widget(title)
        
        # Email input
        email_label = Label(text="Email:", size_hint_y=None, height=30)
        self.add_widget(email_label)
        
        self.email_input = TextInput(
            multiline=False,
            size_hint_y=None,
            height=40,
            hint_text="Enter your email"
        )
        self.add_widget(self.email_input)
        
        # Password input
        password_label = Label(text="Password:", size_hint_y=None, height=30)
        self.add_widget(password_label)
        
        self.password_input = TextInput(
            multiline=False,
            password=True,
            size_hint_y=None,
            height=40,
            hint_text="Enter your password"
        )
        self.add_widget(self.password_input)
        
        # Buttons
        button_layout = BoxLayout(size_hint_y=None, height=50, spacing=10)
        
        login_btn = Button(text="Login")
        login_btn.bind(on_press=self.login)
        button_layout.add_widget(login_btn)
        
        register_btn = Button(text="Register")
        register_btn.bind(on_press=self.register)
        button_layout.add_widget(register_btn)
        
        self.add_widget(button_layout)
        
        # Status label
        self.status_label = Label(
            text="Enter your credentials to continue",
            size_hint_y=None,
            height=30
        )
        self.add_widget(self.status_label)
    
    def login(self, instance):
        """Handle login."""
        email = self.email_input.text.strip()
        password = self.password_input.text.strip()
        
        if not email or not password:
            self.show_popup("Error", "Please enter both email and password")
            return
        
        self.status_label.text = "Logging in..."
        
        if self.api_client.login(email, password):
            self.status_label.text = "Login successful!"
            self.app.switch_to_main()
        else:
            self.status_label.text = "Login failed. Check your credentials."
    
    def register(self, instance):
        """Handle registration."""
        email = self.email_input.text.strip()
        password = self.password_input.text.strip()
        
        if not email or not password:
            self.show_popup("Error", "Please enter both email and password")
            return
        
        if len(password) < 6:
            self.show_popup("Error", "Password must be at least 6 characters")
            return
        
        self.status_label.text = "Registering..."
        
        if self.api_client.register(email, password):
            self.status_label.text = "Registration successful! Please login."
        else:
            self.status_label.text = "Registration failed. Email might already exist."
    
    def show_popup(self, title: str, message: str):
        """Show popup message."""
        content = BoxLayout(orientation="vertical", padding=10, spacing=10)
        content.add_widget(Label(text=message))
        
        close_btn = Button(text="OK", size_hint_y=None, height=40)
        content.add_widget(close_btn)
        
        popup = Popup(
            title=title,
            content=content,
            size_hint=(0.8, 0.4)
        )
        close_btn.bind(on_press=popup.dismiss)
        popup.open()
