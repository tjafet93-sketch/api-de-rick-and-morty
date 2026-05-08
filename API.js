// URL base del punto de enlace (endpoint) de la API de Rick and Morty
const url_api = "https://rickandmortyapi.com/api/character";

// Colección local de personajes cargados para permitir filtrado rápido sin nuevas peticiones
let currentCharacters = []; 
// Punteros URL para la paginación proporcionados por la API
let nextUrl = "";
let prevUrl = "";
// Bandera de control para prevenir múltiples peticiones asíncronas simultáneas
let isLoading = false; 
// Rastreador del número de página actual para la interfaz de usuario
let currentPage = 1;

function updateBrowserUrl(pageNumber) {
    // Busca el elemento del contador por su ID
    const counter = document.getElementById("page-counter");
    // Si el elemento existe, actualiza su contenido con el número de página
    if (counter) counter.innerText = pageNumber;
}

async function requestData(url_api) {
    // Bloqueo de seguridad: si ya hay una carga en curso, aborta la función
    if (isLoading) return;
    
    // Activa visualmente el estado de carga
    toggleLoading(true);
    
    // Espera para que se visualice el spinner
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
        // Realiza la petición GET a la API usando la librería Axios
        const response = await axios.get(url_api); 
        // Desestructura la respuesta para obtener info (metadatos) y results (personajes)
        const { info, results } = response.data;
        
        // Almacena los resultados en memoria para el filtrado posterior
        currentCharacters = results; 
        // Actualiza las URLs de navegación
        nextUrl = info.next;
        prevUrl = info.prev;

        // Limpia la selección del filtro de género al cambiar de página
        document.getElementById("generos").value = "all";
        
        // Actualiza el estado habilitado/deshabilitado de los botones de navegación
        getElementButton(document, 'set', info);
        // Ejecuta la construcción del HTML con los nuevos personajes
        renderHtml(results); 
        // Actualiza el texto informativo de la paginación
        updatePageIndicator(info);
    } catch (error) {
        // Captura y muestra errores de red o de servidor en la consola
        console.error("Error:", error);
    } finally {
        // Desactiva el estado de carga sin importar si la petición falló o tuvo éxito
        toggleLoading(false);
    }
}

function navigate(direction) {
    // Determina si debe usar la URL 'next' o 'prev'
    const targetUrl = direction === 'next' ? nextUrl : prevUrl;
    // Solo procede si existe una URL válida (la API devuelve null en los extremos)
    if (targetUrl) {
        // Extrae el número de página de la URL para actualizar el estado local
        const urlParams = new URL(targetUrl).searchParams;
        currentPage = urlParams.get('page') || 1;
        
        // Refleja el cambio en la UI y solicita los nuevos datos
        updateBrowserUrl(currentPage);
        requestData(targetUrl);
    }
}

function getElementButton(elementButton, operation = 'get', info = null) {
    const btnPrev = document.getElementById("prevBtn");
    const btnNext = document.getElementById("nextBtn");

    // Si la operación es 'set', habilita o deshabilita los botones según existan URLs en la API
    if (operation === 'set' && info) {
        btnPrev.disabled = !info.prev; // Deshabilitar si no hay página previa
        btnNext.disabled = !info.next; // Deshabilitar si no hay página siguiente
    }
}

function renderHtml(data) {
    let element = document.getElementById("character");
    // Limpia el contenedor para evitar que los personajes nuevos se sumen a los viejos
    element.innerHTML = ""; 

    // Itera sobre el array de personajes y genera un template string por cada uno
    data.forEach(character => {
        element.innerHTML += `<li>
            <div class="info">
                <img src="${character.image}" alt="${character.name}">
                <h2>${character.name}</h2>
                <span>${character.gender}</span>
            </div>
        </li>`; 
    });
}

function toggleLoading(state) {
    isLoading = state; // Sincroniza la bandera de estado
    const loader = document.getElementById("loading");
    // Cambia la clase para mostrar u ocultar el elemento
    if (loader) {
        if (state) {
            loader.classList.add("active");
        } else {
            loader.classList.remove("active");
        }
    }
}

function updatePageIndicator(info) {
    const indicator = document.getElementById("page-indicator");
    // Renderiza el texto "Página X de Y"
    if (indicator) indicator.innerText = `Página ${currentPage} de ${info.pages}`;
}

document.getElementById("generos").addEventListener("change", (e) => {
    const selectedGender = e.target.value; // Obtiene el valor del <select>
    if (selectedGender === "all") {
        // Si elige "todos", muestra la lista completa guardada en memoria
        renderHtml(currentCharacters);
    } else {
        // Filtra el array comparando el género (ignorando mayúsculas/minúsculas)
        const filtered = currentCharacters.filter(
            char => char.gender.toLowerCase() === selectedGender.toLowerCase()
        );
        renderHtml(filtered);
    }
});

window.addEventListener('load', () => {
    // Lee los parámetros de búsqueda de la URL actual (ej: ?page=3)
    const queryParams = new URLSearchParams(window.location.search);
    const pageFromUrl = queryParams.get('page');
    
    if (pageFromUrl) {
        // Si hay una página en la URL, carga esa específicamente
        currentPage = parseInt(pageFromUrl);
        updateBrowserUrl(currentPage);
        requestData(`${url_api}?page=${currentPage}`);
    } else {
        // Si no hay parámetros, carga la primera página por defecto
        requestData(url_api);
    }
});