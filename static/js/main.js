document.addEventListener("DOMContentLoaded", () => {
    // --- Navegación entre pestañas ---
    const pestanas = document.querySelectorAll(".pestana");
    const paneles = document.querySelectorAll(".panel");

    pestanas.forEach((btn) => {
        btn.addEventListener("click", () => {
            pestanas.forEach((p) => p.classList.remove("activa"));
            paneles.forEach((panel) => panel.classList.remove("activo"));
            btn.classList.add("activa");
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add("activo");
        });
    });

    // =========================================================
    // MÓDULO 1: MODELO DE TRANSPORTE
    // =========================================================
    const inputOrigenes = document.getElementById("num-origenes");
    const inputDestinos = document.getElementById("num-destinos");
    const tablaTransporte = document.getElementById("tabla-entrada-transporte");
    const indicadorBalance = document.getElementById("indicador-balance");
    const errorTransporte = document.getElementById("error-transporte");
    const resultadosTransporte = document.getElementById("resultados-transporte");

    function generarTablaTransporte() {
        const m = Math.max(2, Math.min(8, parseInt(inputOrigenes.value) || 3));
        const n = Math.max(2, Math.min(8, parseInt(inputDestinos.value) || 4));
        inputOrigenes.value = m;
        inputDestinos.value = n;

        let html = "<thead><tr><th>Origen \\ Destino</th>";
        for (let j = 0; j < n; j++) {
            html += `<th>Destino ${j + 1}</th>`;
        }
        html += `<th class="col-oferta">Oferta</th></tr></thead><tbody>`;

        for (let i = 0; i < m; i++) {
            html += `<tr><th>Origen ${i + 1}</th>`;
            for (let j = 0; j < n; j++) {
                html += `
                    <td>
                        <input type="number" step="any" min="0" value="0"
                               class="input-celda" data-tipo="costo" data-r="${i}" data-c="${j}" required>
                    </td>`;
            }
            html += `
                <td class="col-oferta">
                    <input type="number" step="any" min="0" value="0"
                           class="input-celda" data-tipo="oferta" data-r="${i}" required>
                </td></tr>`;
        }

        html += `<tr class="fila-demanda"><th>Demanda</th>`;
        for (let j = 0; j < n; j++) {
            html += `
                <td>
                    <input type="number" step="any" min="0" value="0"
                           class="input-celda" data-tipo="demanda" data-c="${j}" required>
                </td>`;
        }
        html += `<td id="celda-totales">0 / 0</td></tr></tbody>`;

        tablaTransporte.innerHTML = html;
        tablaTransporte.querySelectorAll("input").forEach((inp) => {
            inp.addEventListener("input", actualizarIndicadorBalance);
        });
        actualizarIndicadorBalance();
        ocultarError(errorTransporte);
    }

    function actualizarIndicadorBalance() {
        const ofertas = Array.from(tablaTransporte.querySelectorAll('[data-tipo="oferta"]'))
            .map((el) => parseFloat(el.value) || 0);
        const demandas = Array.from(tablaTransporte.querySelectorAll('[data-tipo="demanda"]'))
            .map((el) => parseFloat(el.value) || 0);

        const totalOferta = Math.round(ofertas.reduce((a, b) => a + b, 0) * 10000) / 10000;
        const totalDemanda = Math.round(demandas.reduce((a, b) => a + b, 0) * 10000) / 10000;

        const celdaTotales = document.getElementById("celda-totales");
        if (celdaTotales) {
            celdaTotales.textContent = `${totalOferta} / ${totalDemanda}`;
        }

        if (totalOferta === 0 && totalDemanda === 0) {
            indicadorBalance.className = "indicador-balance balance-aviso";
            indicadorBalance.textContent = "Ingresa los valores de costos, oferta y demanda (o carga un ejemplo).";
        } else if (Math.abs(totalOferta - totalDemanda) < 1e-6) {
            indicadorBalance.className = "indicador-balance balance-ok";
            indicadorBalance.textContent = `Modelo balanceado: Oferta total (${totalOferta}) = Demanda total (${totalDemanda}).`;
        } else {
            indicadorBalance.className = "indicador-balance balance-aviso";
            indicadorBalance.textContent =
                `Modelo desbalanceado: Oferta total (${totalOferta}) ≠ Demanda total (${totalDemanda}). ` +
                `El sistema agregará automáticamente una fila o columna ficticia con costo 0.`;
        }
    }

    function cargarEjemploTransporte(balanceado) {
        if (balanceado) {
            inputOrigenes.value = 3;
            inputDestinos.value = 4;
            generarTablaTransporte();
            const costos = [
                [10, 2, 20, 11],
                [12, 7, 9, 20],
                [4, 14, 16, 18],
            ];
            const oferta = [15, 25, 10];
            const demanda = [5, 15, 15, 15];
            rellenarTablaTransporte(costos, oferta, demanda);
        } else {
            inputOrigenes.value = 3;
            inputDestinos.value = 3;
            generarTablaTransporte();
            const costos = [
                [8, 6, 10],
                [9, 12, 13],
                [14, 9, 16],
            ];
            const oferta = [35, 50, 40];
            const demanda = [45, 20, 30];
            rellenarTablaTransporte(costos, oferta, demanda);
        }
    }

    function rellenarTablaTransporte(costos, oferta, demanda) {
        costos.forEach((fila, i) => {
            fila.forEach((val, j) => {
                const inp = tablaTransporte.querySelector(`[data-tipo="costo"][data-r="${i}"][data-c="${j}"]`);
                if (inp) inp.value = val;
            });
        });
        oferta.forEach((val, i) => {
            const inp = tablaTransporte.querySelector(`[data-tipo="oferta"][data-r="${i}"]`);
            if (inp) inp.value = val;
        });
        demanda.forEach((val, j) => {
            const inp = tablaTransporte.querySelector(`[data-tipo="demanda"][data-c="${j}"]`);
            if (inp) inp.value = val;
        });
        actualizarIndicadorBalance();
    }

    document.getElementById("btn-ejemplo-bal").addEventListener("click", () => cargarEjemploTransporte(true));
    document.getElementById("btn-ejemplo-desbal").addEventListener("click", () => cargarEjemploTransporte(false));
    document.getElementById("btn-limpiar-transporte").addEventListener("click", () => {
        generarTablaTransporte();
        resultadosTransporte.classList.add("oculto");
    });

    inputOrigenes.addEventListener("change", generarTablaTransporte);
    inputDestinos.addEventListener("change", generarTablaTransporte);

    document.getElementById("form-transporte").addEventListener("submit", async (e) => {
        e.preventDefault();
        ocultarError(errorTransporte);

        const m = parseInt(inputOrigenes.value);
        const n = parseInt(inputDestinos.value);
        const metodo = document.getElementById("metodo-transporte").value;

        const costos = [];
        const oferta = [];
        const demanda = [];

        for (let i = 0; i < m; i++) {
            const fila = [];
            for (let j = 0; j < n; j++) {
                const val = parseFloat(tablaTransporte.querySelector(`[data-tipo="costo"][data-r="${i}"][data-c="${j}"]`).value);
                if (isNaN(val)) return mostrarError(errorTransporte, "Todos los costos deben ser números válidos.");
                fila.push(val);
            }
            costos.push(fila);
            const ofVal = parseFloat(tablaTransporte.querySelector(`[data-tipo="oferta"][data-r="${i}"]`).value);
            if (isNaN(ofVal)) return mostrarError(errorTransporte, "Todas las ofertas deben ser números válidos.");
            oferta.push(ofVal);
        }

        for (let j = 0; j < n; j++) {
            const demVal = parseFloat(tablaTransporte.querySelector(`[data-tipo="demanda"][data-c="${j}"]`).value);
            if (isNaN(demVal)) return mostrarError(errorTransporte, "Todas las demandas deben ser números válidos.");
            demanda.push(demVal);
        }

        try {
            const resp = await fetch("/api/transporte", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ costos, oferta, demanda, metodo }),
            });
            const data = await resp.json();

            if (!resp.ok) {
                mostrarError(errorTransporte, data.error || "Ocurrió un error al calcular.");
                return;
            }
            renderResultadosTransporte(data);
        } catch (err) {
            mostrarError(errorTransporte, "No se pudo conectar con el servidor Flask.");
        }
    });

    function renderResultadosTransporte(data) {
        const minCosto = Math.min(...data.resultados.map((r) => r.costo_total));

        let html = `
            <div class="tarjeta">
                <h2>Resultados del Modelo de Transporte</h2>
                <div class="alerta alerta-info">${data.mensaje_balance}</div>
                <div class="resumen-grid">
        `;

        data.resultados.forEach((res) => {
            const esMejor = res.costo_total === minCosto;
            html += `
                <div class="resumen-item ${esMejor ? "mejor" : ""}">
                    <div class="resumen-nombre">${res.nombre}</div>
                    <div class="resumen-costo">$ ${res.costo_total}</div>
                    ${esMejor ? '<span class="badge-optimo">Menor costo obtenido</span>' : ""}
                </div>
            `;
        });
        html += `</div></div>`;

        data.resultados.forEach((res) => {
            let rutasHtml = "";
            let tablaHtml = `<div class="tabla-scroll"><table class="tabla-matriz"><thead><tr><th>Origen \\ Destino</th>`;
            data.destinos.forEach((dest) => {
                tablaHtml += `<th>${dest}</th>`;
            });
            tablaHtml += `<th class="col-oferta">Oferta</th></tr></thead><tbody>`;

            res.asignacion.forEach((fila, i) => {
                tablaHtml += `<tr><th>${data.origenes[i]}</th>`;
                fila.forEach((cant, j) => {
                    const costoUnit = data.costos_balanceados[i][j];
                    const asignada = cant > 0;
                    if (asignada) {
                        const subtotal = Math.round(cant * costoUnit * 10000) / 10000;
                        rutasHtml += `<li><strong>${data.origenes[i]} → ${data.destinos[j]}:</strong> ${cant} unidades × costo ${costoUnit} = <strong>${subtotal}</strong></li>`;
                    }
                    tablaHtml += `
                        <td class="celda-resultado ${asignada ? "asignada" : ""}">
                            <span class="costo-mini">Costo: ${costoUnit}</span>
                            <span class="${asignada ? "valor-asignado" : "valor-cero"}">${cant}</span>
                        </td>
                    `;
                });
                tablaHtml += `<td class="col-oferta">${data.oferta_balanceada[i]}</td></tr>`;
            });

            tablaHtml += `<tr class="fila-demanda"><th>Demanda</th>`;
            data.demanda_balanceada.forEach((dem) => {
                tablaHtml += `<td>${dem}</td>`;
            });
            const total = data.oferta_balanceada.reduce((a, b) => a + b, 0);
            tablaHtml += `<td>${total}</td></tr></tbody></table></div>`;

            html += `
                <div class="tarjeta">
                    <div class="encabezado-metodo">
                        <h3>${res.nombre}</h3>
                        <span class="costo-pill">Costo Total: ${res.costo_total}</span>
                    </div>
                    ${tablaHtml}
                    <p style="font-size:0.88rem; font-weight:600; margin-top:10px;">Detalle de envíos activos:</p>
                    <ul class="lista-rutas">${rutasHtml}</ul>
                </div>
            `;
        });

        resultadosTransporte.innerHTML = html;
        resultadosTransporte.classList.remove("oculto");
        resultadosTransporte.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // =========================================================
    // MÓDULO 2: MODELO DE ASIGNACIÓN (MÉTODO HÚNGARO)
    // =========================================================
    const inputRecursos = document.getElementById("num-recursos");
    const inputTareas = document.getElementById("num-tareas");
    const tablaAsignacion = document.getElementById("tabla-entrada-asignacion");
    const errorAsignacion = document.getElementById("error-asignacion");
    const resultadosAsignacion = document.getElementById("resultados-asignacion");

    function generarTablaAsignacion() {
        const m = Math.max(2, Math.min(8, parseInt(inputRecursos.value) || 4));
        const n = Math.max(2, Math.min(8, parseInt(inputTareas.value) || 4));
        inputRecursos.value = m;
        inputTareas.value = n;

        let html = "<thead><tr><th>Recurso \\ Tarea</th>";
        for (let j = 0; j < n; j++) {
            html += `<th>Tarea ${j + 1}</th>`;
        }
        html += "</tr></thead><tbody>";

        for (let i = 0; i < m; i++) {
            html += `<tr><th>Recurso ${i + 1}</th>`;
            for (let j = 0; j < n; j++) {
                html += `
                    <td>
                        <input type="number" step="any" value="0"
                               class="input-celda" data-asig="true" data-r="${i}" data-c="${j}" required>
                    </td>`;
            }
            html += "</tr>";
        }
        html += "</tbody>";
        tablaAsignacion.innerHTML = html;
        ocultarError(errorAsignacion);
    }

    document.getElementById("btn-ejemplo-asig").addEventListener("click", () => {
        inputRecursos.value = 4;
        inputTareas.value = 4;
        generarTablaAsignacion();
        const ejemplo = [
            [9, 2, 7, 8],
            [6, 4, 3, 7],
            [5, 8, 1, 8],
            [7, 6, 9, 4],
        ];
        ejemplo.forEach((fila, i) => {
            fila.forEach((val, j) => {
                const inp = tablaAsignacion.querySelector(`[data-r="${i}"][data-c="${j}"]`);
                if (inp) inp.value = val;
            });
        });
    });

    document.getElementById("btn-limpiar-asig").addEventListener("click", () => {
        generarTablaAsignacion();
        resultadosAsignacion.classList.add("oculto");
    });

    inputRecursos.addEventListener("change", generarTablaAsignacion);
    inputTareas.addEventListener("change", generarTablaAsignacion);

    document.getElementById("form-asignacion").addEventListener("submit", async (e) => {
        e.preventDefault();
        ocultarError(errorAsignacion);

        const m = parseInt(inputRecursos.value);
        const n = parseInt(inputTareas.value);
        const objetivo = document.getElementById("objetivo-asignacion").value;

        const costos = [];
        for (let i = 0; i < m; i++) {
            const fila = [];
            for (let j = 0; j < n; j++) {
                const val = parseFloat(tablaAsignacion.querySelector(`[data-r="${i}"][data-c="${j}"]`).value);
                if (isNaN(val)) return mostrarError(errorAsignacion, "Todos los valores de la matriz deben ser numéricos.");
                fila.push(val);
            }
            costos.push(fila);
        }

        try {
            const resp = await fetch("/api/asignacion", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ costos, objetivo }),
            });
            const data = await resp.json();

            if (!resp.ok) {
                mostrarError(errorAsignacion, data.error || "Error al resolver la asignación.");
                return;
            }
            renderResultadosAsignacion(data, costos);
        } catch (err) {
            mostrarError(errorAsignacion, "No se pudo conectar con el servidor Flask.");
        }
    });

    function renderResultadosAsignacion(data, matrizOriginal) {
        const m = matrizOriginal.length;
        const n = matrizOriginal[0].length;

        let tablaHtml = `<div class="tabla-scroll"><table class="tabla-matriz"><thead><tr><th>Recurso \\ Tarea</th>`;
        for (let j = 0; j < n; j++) tablaHtml += `<th>Tarea ${j + 1}</th>`;
        tablaHtml += `</tr></thead><tbody>`;

        for (let i = 0; i < m; i++) {
            tablaHtml += `<tr><th>Recurso ${i + 1}</th>`;
            for (let j = 0; j < n; j++) {
                const elegida = data.matriz_binaria[i][j] === 1;
                tablaHtml += `
                    <td class="celda-resultado ${elegida ? "asignada" : ""}">
                        <span class="${elegida ? "valor-asignado" : "valor-cero"}">
                            ${matrizOriginal[i][j]} ${elegida ? "✓" : ""}
                        </span>
                    </td>
                `;
            }
            tablaHtml += `</tr>`;
        }
        tablaHtml += `</tbody></table></div>`;

        const listaHtml = data.asignaciones
            .map((a) => `<li><strong>${a.recurso} → ${a.tarea}</strong> (Valor: <strong>${a.costo}</strong>)</li>`)
            .join("");

        resultadosAsignacion.innerHTML = `
            <div class="tarjeta">
                <div class="encabezado-metodo">
                    <h3>${data.nombre}</h3>
                    <span class="costo-pill">Total Óptimo: ${data.costo_total}</span>
                </div>
                ${tablaHtml}
                <p style="font-size:0.88rem; font-weight:600; margin-top:10px;">Asignaciones óptimas:</p>
                <ul class="lista-rutas">${listaHtml}</ul>
            </div>
        `;
        resultadosAsignacion.classList.remove("oculto");
        resultadosAsignacion.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Utilidades de error
    function mostrarError(contenedor, mensaje) {
        contenedor.textContent = mensaje;
        contenedor.classList.remove("oculto");
    }

    function ocultarError(contenedor) {
        contenedor.classList.add("oculto");
        contenedor.textContent = "";
    }

    // Inicializar tablas con un ejemplo cargado al abrir la app
    cargarEjemploTransporte(true);
    generarTablaAsignacion();
});