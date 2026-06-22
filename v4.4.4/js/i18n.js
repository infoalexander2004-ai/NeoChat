(function() {
'use strict';

const translations = {
  ru: {
    app_name: 'NeoChat',
    auth_register: 'Регистрация нового пользователя',
    auth_login: 'Вход в аккаунт',
    name_label: 'Ваше Имя',
    username_label: 'Имя пользователя (Username)',
    phone_label: 'Номер телефона',
    email_label: 'Email',
    pass_label: 'Пароль',
    btn_register: 'Создать аккаунт',
    btn_login: 'Войти',
    auth_switch_text: 'Уже зарегистрированы?',
    auth_switch_btn: 'Войти в аккаунт',
    auth_switch_text_login: 'Нет аккаунта?',
    auth_switch_btn_login: 'Регистрация',
    m_profile: 'Мой профиль',
    m_group: 'Создать группу',
    m_channel: 'Создать канал',
    m_contacts: 'Контакты',
    m_calls: 'Звонки',
    m_saved: 'Избранное',
    m_settings: 'Настройки',
    m_night: 'Ночной режим',
    search_placeholder: 'Поиск...',
    no_chats: 'Нет чатов',
    typing: 'печатает...',
    online: 'в сети',
    last_seen_just: 'только что',
    last_seen_min: 'был(a) {n} мин. назад',
    last_seen_hour: 'был(a) {n} ч. назад',
    last_seen_day: 'был(a) {n} дн. назад',
    new_message: 'Новое сообщение',
    admin_panel: 'Административная панель',
    logout: 'Выйти из аккаунта',
    saved_messages: 'Личное облако',
    telegram_service: 'NeoChat',
  },
  en: {
    app_name: 'NeoChat',
    auth_register: 'Register new user',
    auth_login: 'Login',
    name_label: 'Your Name',
    username_label: 'Username',
    phone_label: 'Phone Number',
    email_label: 'Email',
    pass_label: 'Password',
    btn_register: 'Create Account',
    btn_login: 'Sign In',
    auth_switch_text: 'Already registered?',
    auth_switch_btn: 'Sign In',
    auth_switch_text_login: 'No account?',
    auth_switch_btn_login: 'Register',
    m_profile: 'My Profile',
    m_group: 'Create Group',
    m_channel: 'Create Channel',
    m_contacts: 'Contacts',
    m_calls: 'Calls',
    m_saved: 'Saved Messages',
    m_settings: 'Settings',
    m_night: 'Night Mode',
    search_placeholder: 'Search...',
    no_chats: 'No chats',
    typing: 'typing...',
    online: 'online',
    last_seen_just: 'just now',
    last_seen_min: 'last seen {n} min ago',
    last_seen_hour: 'last seen {n} h ago',
    last_seen_day: 'last seen {n} d ago',
    new_message: 'New message',
    admin_panel: 'Admin Panel',
    logout: 'Log Out',
    saved_messages: 'Saved Messages',
    telegram_service: 'NeoChat',
  },
  de: {
    app_name: 'NeoChat',
    auth_register: 'Neuen Benutzer registrieren',
    auth_login: 'Anmelden',
    name_label: 'Ihr Name',
    username_label: 'Benutzername',
    phone_label: 'Telefonnummer',
    email_label: 'E-Mail',
    pass_label: 'Passwort',
    btn_register: 'Konto erstellen',
    btn_login: 'Einloggen',
    auth_switch_text: 'Bereits registriert?',
    auth_switch_btn: 'Einloggen',
    auth_switch_text_login: 'Kein Konto?',
    auth_switch_btn_login: 'Registrieren',
    m_profile: 'Mein Profil',
    m_group: 'Gruppe erstellen',
    m_channel: 'Kanal erstellen',
    m_contacts: 'Kontakte',
    m_calls: 'Anrufe',
    m_saved: 'Gespeicherte Nachrichten',
    m_settings: 'Einstellungen',
    m_night: 'Nachtmodus',
    search_placeholder: 'Suche...',
    no_chats: 'Keine Chats',
    typing: 'schreibt...',
    online: 'online',
    last_seen_just: 'gerade eben',
    last_seen_min: 'zuletzt vor {n} Min.',
    last_seen_hour: 'zuletzt vor {n} Std.',
    last_seen_day: 'zuletzt vor {n} Tagen',
    new_message: 'Neue Nachricht',
    admin_panel: 'Admin-Panel',
    logout: 'Abmelden',
    saved_messages: 'Gespeicherte Nachrichten',
    telegram_service: 'NeoChat',
  },
  fr: {
    app_name: 'NeoChat',
    auth_register: "Inscrire un nouvel utilisateur",
    auth_login: 'Connexion',
    name_label: 'Votre nom',
    username_label: "Nom d'utilisateur",
    phone_label: 'Numéro de téléphone',
    email_label: 'E-mail',
    pass_label: 'Mot de passe',
    btn_register: 'Créer un compte',
    btn_login: 'Se connecter',
    auth_switch_text: 'Déjà inscrit?',
    auth_switch_btn: 'Se connecter',
    auth_switch_text_login: 'Pas de compte?',
    auth_switch_btn_login: "S'inscrire",
    m_profile: 'Mon profil',
    m_group: 'Créer un groupe',
    m_channel: 'Créer une chaîne',
    m_contacts: 'Contacts',
    m_calls: 'Appels',
    m_saved: 'Messages enregistrés',
    m_settings: 'Paramètres',
    m_night: 'Mode nuit',
    search_placeholder: 'Rechercher...',
    no_chats: 'Aucun chat',
    typing: 'tape...',
    online: 'en ligne',
    last_seen_just: "à l'instant",
    last_seen_min: 'vu il y a {n} min',
    last_seen_hour: 'vu il y a {n} h',
    last_seen_day: 'vu il y a {n} j',
    new_message: 'Nouveau message',
    admin_panel: "Panneau d'administration",
    logout: 'Se déconnecter',
    saved_messages: 'Messages enregistrés',
    telegram_service: 'NeoChat',
  },
  es: {
    app_name: 'NeoChat',
    auth_register: 'Registrar nuevo usuario',
    auth_login: 'Iniciar sesión',
    name_label: 'Su nombre',
    username_label: 'Nombre de usuario',
    phone_label: 'Número de teléfono',
    email_label: 'Correo electrónico',
    pass_label: 'Contraseña',
    btn_register: 'Crear cuenta',
    btn_login: 'Iniciar sesión',
    auth_switch_text: '¿Ya registrado?',
    auth_switch_btn: 'Iniciar sesión',
    auth_switch_text_login: '¿Sin cuenta?',
    auth_switch_btn_login: 'Registrarse',
    m_profile: 'Mi perfil',
    m_group: 'Crear grupo',
    m_channel: 'Crear canal',
    m_contacts: 'Contactos',
    m_calls: 'Llamadas',
    m_saved: 'Mensajes guardados',
    m_settings: 'Ajustes',
    m_night: 'Modo nocturno',
    search_placeholder: 'Buscar...',
    no_chats: 'Sin chats',
    typing: 'escribiendo...',
    online: 'en línea',
    last_seen_just: 'ahora mismo',
    last_seen_min: 'visto hace {n} min',
    last_seen_hour: 'visto hace {n} h',
    last_seen_day: 'visto hace {n} d',
    new_message: 'Nuevo mensaje',
    admin_panel: 'Panel de administración',
    logout: 'Cerrar sesión',
    saved_messages: 'Mensajes guardados',
    telegram_service: 'NeoChat',
  }
};

let currentLocale = 'ru';

function t(key, params) {
  const dict = translations[currentLocale] || translations.ru;
  let text = dict[key] || translations.ru[key] || key;
  if (params) {
    for (const k in params) {
      text = text.replace('{' + k + '}', params[k]);
    }
  }
  return text;
}

function setLocale(locale) {
  if (translations[locale]) {
    currentLocale = locale;
    localStorage.setItem('neochat_locale', locale);
    applyI18n();
    return true;
  }
  return false;
}

function getLocale() {
  return currentLocale;
}

function applyI18n() {
  // Map element IDs to translation keys
  const map = {
    'auth-sub': 'auth_register',
    'label-name': 'name_label',
    'label-pass': 'pass_label',
    'btn-primary': null, // dynamic
    'auth-switch-text': 'auth_switch_text',
    'auth-switch-btn': 'auth_switch_btn',
    'm-profile': 'm_profile',
    'm-group': 'm_group',
    'm-channel': 'm_channel',
    'm-contacts': 'm_contacts',
    'm-calls': 'm_calls',
    'm-saved': 'm_saved',
    'm-settings': 'm_settings',
    'm-night': 'm_night',
    'text-add-acc': null,
  };
  for (const [id, key] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el && key) {
      el.textContent = t(key);
    }
  }
  // Dynamic elements
  const searchInput = document.querySelector('#search-input');
  if (searchInput) searchInput.placeholder = t('search_placeholder');
}

// Expose globally
window.__ = t;
window.setLocale = setLocale;
window.getLocale = getLocale;

// Load saved locale
const saved = localStorage.getItem('neochat_locale');
if (saved && translations[saved]) {
  currentLocale = saved;
}

console.log('i18n loaded, locale:', currentLocale);
})();
