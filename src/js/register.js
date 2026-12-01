'use strict';

function initRegisterForm() {
  const form = document.getElementById('form_container');
  const nameInput = document.getElementById('name_input');
  const emailInput = document.getElementById('email_input');
  const cpfInput = document.getElementById('cpf_input');
  const submitButton = document.getElementById('register_button');
  const message = document.getElementById('form_message');

  if (!form || !nameInput || !emailInput || !cpfInput || !submitButton || !message) {
    console.warn('register.js: algum elemento do formulário não foi encontrado (confira os ids no HTML).');
    return;
  }

  // UTILITARIOS

  // Aplica a máscara 000.000.000-00 enquanto o usuário digita
  function formatCpf(value) {
    return value
      .replace(/\D/g, '')
      .slice(0, 11)
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }

  // Mesma regra do servidor, só para dar retorno rápido. O servidor continua sendo a validação oficial
  function isValidCpf(value) {
    const cpf = value.replace(/\D/g, '');
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

    for (const length of [9, 10]) {
      let sum = 0;
      for (let i = 0; i < length; i++) {
        sum += Number(cpf[i]) * (length + 1 - i);
      }
      if (((sum * 10) % 11) % 10 !== Number(cpf[length])) return false;
    }
    return true;
  }

  function showMessage(text, type) {
    message.textContent = text;
    message.className = `form_message ${type}`;
  }

  function clearMessage() {
    message.textContent = '';
    message.className = 'form_message';
  }

  function setLoading(isLoading) {
    submitButton.disabled = isLoading;
    submitButton.textContent = isLoading ? 'Sending...' : 'Submit';
  }

  // EVENTOS

  cpfInput.addEventListener('input', () => {
    cpfInput.value = formatCpf(cpfInput.value);
  });

  form.addEventListener('submit', async (event) => {
    // Sempre cancela o envio padrão, o CPF não fica visivel na URL e o envio é feito via fetch
    event.preventDefault();
    clearMessage();

    const payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      cpf: cpfInput.value,
    };

    if (payload.name.length < 2) {
      showMessage('Informe seu nome.', 'error');
      return;
    }
    if (!isValidCpf(payload.cpf)) {
      showMessage('Informe um CPF válido.', 'error');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        showMessage(data.message || 'Inscrição realizada com sucesso!', 'success');
        form.reset();
        return;
      }

      const fieldError = data.errors && Object.values(data.errors)[0];
      showMessage(fieldError || data.error || 'Não foi possível concluir a inscrição.', 'error');
    } catch {
      showMessage('Não foi possível conectar ao servidor. Tente novamente.', 'error');
    } finally {
      setLoading(false);
    }
  });
}

// Inicializa a página quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRegisterForm);
} else {
  initRegisterForm();
}
