"""Create ping screen."""

from kivy.uix.boxlayout import BoxLayout
from kivy.uix.button import Button
from kivy.uix.label import Label
from kivy.uix.textinput import TextInput
from kivy.uix.popup import Popup

from app.api_client import APIClient
from app.config import DEFAULT_LAT, DEFAULT_LON


class CreatePingScreen(BoxLayout):
    """Screen for creating a new ping."""
    
    def __init__(self, app_instance, **kwargs):
        super().__init__(**kwargs)
        self.app = app_instance
        self.api_client = APIClient()
        self.orientation = "vertical"
        self.padding = 20
        self.spacing = 10
        
        self.setup_ui()
    
    def setup_ui(self):
        """Setup the create ping UI."""
        # Title
        title = Label(
            text="Create New Ping",
            size_hint_y=None,
            height=50,
            font_size=20
        )
        self.add_widget(title)
        
        # From address
        from_label = Label(text="Откуда:", size_hint_y=None, height=30)
        self.add_widget(from_label)
        
        self.from_input = TextInput(
            hint_text="Название улицы, номер",
            multiline=False,
            size_hint_y=None,
            height=40
        )
        self.add_widget(self.from_input)
        
        # To address
        to_label = Label(text="Куда:", size_hint_y=None, height=30)
        self.add_widget(to_label)
        
        self.to_input = TextInput(
            hint_text="Название улицы, номер",
            multiline=False,
            size_hint_y=None,
            height=40
        )
        self.add_widget(self.to_input)
        
        # Note input
        note_label = Label(text="Description:", size_hint_y=None, height=30)
        self.add_widget(note_label)
        
        self.note_input = TextInput(
            multiline=True,
            size_hint_y=None,
            height=100,
            hint_text="Describe what help you need..."
        )
        self.add_widget(self.note_input)
        
        # Stake input
        stake_label = Label(text="Stake (Ping Coins):", size_hint_y=None, height=30)
        self.add_widget(stake_label)
        
        self.stake_input = TextInput(
            multiline=False,
            size_hint_y=None,
            height=40,
            hint_text="Enter amount to stake",
            input_filter="float"
        )
        self.add_widget(self.stake_input)
        
        # Buttons
        button_layout = BoxLayout(size_hint_y=None, height=50, spacing=10)
        
        back_btn = Button(text="Back")
        back_btn.bind(on_press=self.go_back)
        button_layout.add_widget(back_btn)
        
        create_btn = Button(text="Create Ping")
        create_btn.bind(on_press=self.create_ping)
        button_layout.add_widget(create_btn)
        
        self.add_widget(button_layout)
        
        # Status label
        self.status_label = Label(
            text="Fill in the details to create your ping",
            size_hint_y=None,
            height=30
        )
        self.add_widget(self.status_label)
    
    def create_ping(self, instance):
        """Create a new ping."""
        note = self.note_input.text.strip()
        stake_text = self.stake_input.text.strip()
        from_address = self.from_input.text.strip()
        to_address = self.to_input.text.strip()
        
        if not note:
            self.show_popup("Ошибка", "Пожалуйста, введите описание")
            return
        
        if not from_address:
            self.show_popup("Ошибка", "Пожалуйста, укажите адрес откуда")
            return
            
        if not to_address:
            self.show_popup("Ошибка", "Пожалуйста, укажите адрес куда")
            return
        
        if not stake_text:
            self.show_popup("Ошибка", "Пожалуйста, введите сумму ставки")
            return
        
        try:
            stake = float(stake_text)
            if stake <= 0:
                self.show_popup("Ошибка", "Ставка должна быть больше 0")
                return
        except ValueError:
            self.show_popup("Ошибка", "Пожалуйста, введите корректную сумму ставки")
            return
        
        self.status_label.text = "Создание пинга..."
        
        # Add address information to the note
        full_note = f"Откуда: {from_address}\nКуда: {to_address}\n\nОписание: {note}"
        
        # Use default location for now (in real app, get from GPS)
        result = self.api_client.create_ping(
            lat=DEFAULT_LAT,
            lon=DEFAULT_LON,
            note=full_note,
            stake=stake
        )
        
        if result:
            self.status_label.text = "Пинг успешно создан!"
            self.show_popup("Успех", "Ваш пинг создан и теперь виден другим пользователям.")
            # Clear form
            self.note_input.text = ""
            self.stake_input.text = ""
            self.from_input.text = ""
            self.to_input.text = ""
        else:
            self.status_label.text = "Не удалось создать пинг"
    
    def go_back(self, instance):
        """Go back to map screen."""
        self.app.switch_to_map()
    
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
