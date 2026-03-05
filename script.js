const revealNodes = document.querySelectorAll('.reveal');

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);

revealNodes.forEach((node) => observer.observe(node));

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  const root = document.documentElement;
  const maxShift = 160;
  const depth = 0.18;
  let targetShift = 0;
  let currentShift = 0;
  let rafId = 0;

  const animateParallax = () => {
    currentShift += (targetShift - currentShift) * 0.12;
    root.style.setProperty('--bg-parallax-y', `${currentShift.toFixed(2)}px`);

    if (Math.abs(targetShift - currentShift) > 0.1) {
      rafId = window.requestAnimationFrame(animateParallax);
    } else {
      rafId = 0;
    }
  };

  const onScroll = () => {
    targetShift = Math.min(window.scrollY * depth, maxShift);
    if (!rafId) {
      rafId = window.requestAnimationFrame(animateParallax);
    }
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
}

const yearNode = document.getElementById('current-year');
if (yearNode) {
  yearNode.textContent = new Date().getFullYear();
}

const LOGIN_KEY = 'ccc_login_state_v1';
const USERS_KEY = 'ccc_users_v1';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginStatus = document.getElementById('login-status');
const loginFeedback = document.getElementById('login-feedback');
const registerFeedback = document.getElementById('register-feedback');
const logoutBtn = document.getElementById('logout-btn');

function normalizeEmail(value) {
  return (value || '').trim().toLowerCase();
}

function readLoginState() {
  try {
    const fromLocal = localStorage.getItem(LOGIN_KEY);
    const fromSession = sessionStorage.getItem(LOGIN_KEY);
    const raw = fromLocal || fromSession;
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeLoginState(state, keepConnected) {
  try {
    const raw = JSON.stringify(state);
    if (keepConnected) {
      localStorage.setItem(LOGIN_KEY, raw);
      sessionStorage.removeItem(LOGIN_KEY);
      return;
    }
    sessionStorage.setItem(LOGIN_KEY, raw);
    localStorage.removeItem(LOGIN_KEY);
  } catch (error) {
    // Ignore storage errors to avoid breaking UI behavior.
  }
}

function clearLoginState() {
  try {
    localStorage.removeItem(LOGIN_KEY);
    sessionStorage.removeItem(LOGIN_KEY);
  } catch (error) {
    // Ignore storage errors to avoid breaking UI behavior.
  }
}

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const users = raw ? JSON.parse(raw) : [];
    return Array.isArray(users) ? users : [];
  } catch (error) {
    return [];
  }
}

function writeUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (error) {
    // Ignore storage errors to avoid breaking UI behavior.
  }
}

function setFeedback(node, message, type) {
  if (!node) return;
  node.textContent = message;
  node.classList.remove('success', 'error');
  if (type) {
    node.classList.add(type);
  }
}

function setLoginFeedback(message, type) {
  setFeedback(loginFeedback, message, type);
}

function setRegisterFeedback(message, type) {
  setFeedback(registerFeedback, message, type);
}

function renderLoginState(state) {
  if (!loginStatus || !logoutBtn) return;
  if (!state || !state.email) {
    loginStatus.textContent = 'Voce ainda nao fez login.';
    logoutBtn.hidden = true;
    return;
  }

  if (state.name) {
    loginStatus.textContent = `Logado como ${state.name} (${state.email}).`;
  } else {
    loginStatus.textContent = `Logado como ${state.email}.`;
  }
  logoutBtn.hidden = false;
}

if (registerForm) {
  registerForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const nameInput = document.getElementById('register-name');
    const emailInput = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput = document.getElementById('register-confirm-password');
    const termsInput = document.getElementById('register-terms');

    const name = nameInput ? nameInput.value.trim() : '';
    const email = normalizeEmail(emailInput ? emailInput.value : '');
    const password = passwordInput ? passwordInput.value : '';
    const confirmPassword = confirmInput ? confirmInput.value : '';
    const acceptedTerms = Boolean(termsInput && termsInput.checked);

    if (!name || !email || !password || !confirmPassword) {
      setRegisterFeedback('Preencha todos os campos do cadastro.', 'error');
      return;
    }

    if (!email.includes('@')) {
      setRegisterFeedback('Informe um e-mail valido.', 'error');
      return;
    }

    if (password.length < 6) {
      setRegisterFeedback('A senha precisa ter no minimo 6 caracteres.', 'error');
      return;
    }

    if (password !== confirmPassword) {
      setRegisterFeedback('A confirmacao de senha nao confere.', 'error');
      return;
    }

    if (!acceptedTerms) {
      setRegisterFeedback('Voce precisa aceitar os termos para continuar.', 'error');
      return;
    }

    const users = readUsers();
    const alreadyExists = users.some((user) => normalizeEmail(user.email) === email);
    if (alreadyExists) {
      setRegisterFeedback('Ja existe cadastro com este e-mail.', 'error');
      return;
    }

    users.push({
      name,
      email,
      password,
      createdAt: new Date().toISOString(),
    });
    writeUsers(users);

    if (document.getElementById('login-email')) {
      document.getElementById('login-email').value = email;
    }
    if (document.getElementById('login-password')) {
      document.getElementById('login-password').value = password;
    }

    setRegisterFeedback('Cadastro criado com sucesso. Agora faca seu login.', 'success');
    setLoginFeedback('', '');
    registerForm.reset();
  });
}

if (loginForm) {
  renderLoginState(readLoginState());

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const rememberInput = document.getElementById('login-remember');

    const email = normalizeEmail(emailInput ? emailInput.value : '');
    const password = passwordInput ? passwordInput.value : '';
    const keepConnected = Boolean(rememberInput && rememberInput.checked);

    if (!email || !password) {
      setLoginFeedback('Preencha e-mail e senha para continuar.', 'error');
      return;
    }

    const users = readUsers();
    if (users.length === 0) {
      setLoginFeedback('Nenhum cadastro encontrado. Crie seu cadastro primeiro.', 'error');
      return;
    }

    const user = users.find((item) => normalizeEmail(item.email) === email);
    if (!user) {
      setLoginFeedback('Conta nao encontrada. Verifique o e-mail ou faca seu cadastro.', 'error');
      return;
    }

    if (user.password !== password) {
      setLoginFeedback('Senha incorreta. Tente novamente.', 'error');
      return;
    }

    const state = {
      name: user.name,
      email: user.email,
      loggedAt: new Date().toISOString(),
    };

    writeLoginState(state, keepConnected);
    renderLoginState(state);
    setLoginFeedback('Login realizado com sucesso.', 'success');
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    clearLoginState();
    renderLoginState(null);
    setLoginFeedback('Voce saiu da conta.', 'success');
  });
}
