document.getElementById('btnEntrar').addEventListener('click', function () {
    const spinner = document.getElementById('btnSpinner');
    const buttonText = this.querySelector('span');

    // Activa el efecto visual de carga
    spinner.style.display = 'block';
    buttonText.textContent = 'Iniciando...';
    this.style.pointerEvents = 'none'; // Evita múltiples clics

    // Simulación de transición al simulador (redirección después de 1.5 segundos)
    setTimeout(() => {
        alert('¡Bienvenido al Simulador! Aquí puedes redirigir a tu juego o aplicación principal.');
        // Si tienes otra página para el simulador, descomenta la línea de abajo y pon su nombre:
        // window.location.href = 'simulador.html';

        // Reset por si acaso
        spinner.style.display = 'none';
        buttonText.textContent = 'Entrar al Simulador';
        this.style.pointerEvents = 'auto';
    }, 1500);
});