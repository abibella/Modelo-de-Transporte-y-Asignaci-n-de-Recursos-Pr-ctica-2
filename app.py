from flask import Flask, render_template, request, jsonify
import numpy as np
from scipy.optimize import linprog, linear_sum_assignment

app = Flask(__name__)


def limpiar_matriz(matriz):
    """Redondea valores para evitar decimales residuales de punto flotante."""
    resultado = []
    for fila in matriz:
        fila_limpia = []
        for val in fila:
            v = round(float(val), 4)
            if abs(v) < 1e-7:
                v = 0
            elif v.is_integer():
                v = int(v)
            fila_limpia.append(v)
        resultado.append(fila_limpia)
    return resultado


def limpiar_numero(valor):
    v = round(float(valor), 4)
    if abs(v) < 1e-7:
        return 0
    return int(v) if v.is_integer() else v


def balancear_transporte(costos, oferta, demanda):
    """Agrega un origen o destino ficticio con costo 0 si oferta != demanda."""
    costos = [list(map(float, fila)) for fila in costos]
    oferta = list(map(float, oferta))
    demanda = list(map(float, demanda))

    m = len(oferta)
    n = len(demanda)
    origenes = [f"Origen {i + 1}" for i in range(m)]
    destinos = [f"Destino {j + 1}" for j in range(n)]

    total_oferta = sum(oferta)
    total_demanda = sum(demanda)
    mensaje_balance = "El problema está balanceado (Oferta total = Demanda total)."

    if total_oferta > total_demanda + 1e-9:
        diferencia = total_oferta - total_demanda
        demanda.append(diferencia)
        for fila in costos:
            fila.append(0.0)
        destinos.append("Destino Ficticio")
        mensaje_balance = (
            f"Problema desbalanceado (Oferta {limpiar_numero(total_oferta)} > "
            f"Demanda {limpiar_numero(total_demanda)}). Se agregó un Destino Ficticio "
            f"con demanda de {limpiar_numero(diferencia)} y costo 0."
        )
    elif total_demanda > total_oferta + 1e-9:
        diferencia = total_demanda - total_oferta
        oferta.append(diferencia)
        costos.append([0.0] * n)
        origenes.append("Origen Ficticio")
        mensaje_balance = (
            f"Problema desbalanceado (Demanda {limpiar_numero(total_demanda)} > "
            f"Oferta {limpiar_numero(total_oferta)}). Se agregó un Origen Ficticio "
            f"con oferta de {limpiar_numero(diferencia)} y costo 0."
        )

    return costos, oferta, demanda, origenes, destinos, mensaje_balance


def calcular_costo_total(costos, asignacion):
    return float(np.sum(np.array(costos) * np.array(asignacion)))


def metodo_esquina_noroeste(costos, oferta, demanda):
    m, n = len(oferta), len(demanda)
    s = oferta.copy()
    d = demanda.copy()
    asignacion = np.zeros((m, n), dtype=float)

    i, j = 0, 0
    while i < m and j < n:
        cantidad = min(s[i], d[j])
        asignacion[i][j] = cantidad
        s[i] -= cantidad
        d[j] -= cantidad

        if s[i] <= 1e-9 and d[j] <= 1e-9:
            i += 1
            j += 1
        elif s[i] <= 1e-9:
            i += 1
        else:
            j += 1

    return {
        "nombre": "Regla de la Esquina Noroeste",
        "asignacion": limpiar_matriz(asignacion),
        "costo_total": limpiar_numero(calcular_costo_total(costos, asignacion)),
    }


def metodo_minimo_costo(costos, oferta, demanda):
    m, n = len(oferta), len(demanda)
    s = oferta.copy()
    d = demanda.copy()
    asignacion = np.zeros((m, n), dtype=float)

    filas_activas = set(range(m))
    cols_activas = set(range(n))

    while filas_activas and cols_activas:
        # Buscar la celda con menor costo; en empate, priorizar mayor asignación posible
        mejor_celda = min(
            ((r, c) for r in filas_activas for c in cols_activas),
            key=lambda rc: (costos[rc[0]][rc[1]], -min(s[rc[0]], d[rc[1]])),
        )
        r, c = mejor_celda
        cantidad = min(s[r], d[c])
        asignacion[r][c] = cantidad
        s[r] -= cantidad
        d[c] -= cantidad

        if s[r] <= 1e-9:
            filas_activas.remove(r)
        if d[c] <= 1e-9:
            cols_activas.remove(c)

    return {
        "nombre": "Método de Mínimo Costo",
        "asignacion": limpiar_matriz(asignacion),
        "costo_total": limpiar_numero(calcular_costo_total(costos, asignacion)),
    }


def metodo_vogel(costos, oferta, demanda):
    m, n = len(oferta), len(demanda)
    s = oferta.copy()
    d = demanda.copy()
    asignacion = np.zeros((m, n), dtype=float)

    filas_activas = set(range(m))
    cols_activas = set(range(n))

    while filas_activas and cols_activas:
        if len(filas_activas) == 1:
            r = next(iter(filas_activas))
            for c in cols_activas:
                asignacion[r][c] = d[c]
            break

        if len(cols_activas) == 1:
            c = next(iter(cols_activas))
            for r in filas_activas:
                asignacion[r][c] = s[r]
            break

        penalizaciones_filas = {}
        for r in filas_activas:
            vals = sorted(costos[r][c] for c in cols_activas)
            penalizaciones_filas[r] = vals[1] - vals[0]

        penalizaciones_cols = {}
        for c in cols_activas:
            vals = sorted(costos[r][c] for r in filas_activas)
            penalizaciones_cols[c] = vals[1] - vals[0]

        max_fila = max(penalizaciones_filas, key=penalizaciones_filas.get)
        max_col = max(penalizaciones_cols, key=penalizaciones_cols.get)

        if penalizaciones_filas[max_fila] >= penalizaciones_cols[max_col]:
            r = max_fila
            c = min(cols_activas, key=lambda col: (costos[r][col], -min(s[r], d[col])))
        else:
            c = max_col
            r = min(filas_activas, key=lambda fil: (costos[fil][c], -min(s[fil], d[c])))

        cantidad = min(s[r], d[c])
        asignacion[r][c] = cantidad
        s[r] -= cantidad
        d[c] -= cantidad

        if s[r] <= 1e-9:
            filas_activas.remove(r)
        if d[c] <= 1e-9:
            cols_activas.remove(c)

    return {
        "nombre": "Método de Aproximación de Vogel",
        "asignacion": limpiar_matriz(asignacion),
        "costo_total": limpiar_numero(calcular_costo_total(costos, asignacion)),
    }


def metodo_optimo_scipy(costos, oferta, demanda):
    """Encuentra la solución óptima global usando programación lineal (SciPy HiGHS)."""
    m, n = len(oferta), len(demanda)
    c = np.array(costos, dtype=float).flatten()

    A_eq = []
    b_eq = []

    # Restricciones de oferta (cada fila suma su oferta)
    for i in range(m):
        fila = np.zeros(m * n)
        fila[i * n : (i + 1) * n] = 1
        A_eq.append(fila)
        b_eq.append(oferta[i])

    # Restricciones de demanda (cada columna suma su demanda)
    for j in range(n):
        fila = np.zeros(m * n)
        for i in range(m):
            fila[i * n + j] = 1
        A_eq.append(fila)
        b_eq.append(demanda[j])

    res = linprog(c, A_eq=A_eq, b_eq=b_eq, bounds=(0, None), method="highs")

    if not res.success:
        raise ValueError("No se pudo encontrar una solución óptima para los datos ingresados.")

    asignacion = res.x.reshape((m, n))
    return {
        "nombre": "Solución Óptima (Programación Lineal - SciPy)",
        "asignacion": limpiar_matriz(asignacion),
        "costo_total": limpiar_numero(res.fun),
    }


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/transporte", methods=["POST"])
def resolver_transporte():
    try:
        datos = request.get_json()
        costos = datos.get("costos", [])
        oferta = datos.get("oferta", [])
        demanda = datos.get("demanda", [])
        metodo = datos.get("metodo", "todos")

        if not costos or not oferta or not demanda:
            return jsonify({"error": "Debes completar costos, oferta y demanda."}), 400

        if any(float(x) < 0 for x in oferta) or any(float(x) < 0 for x in demanda):
            return jsonify({"error": "La oferta y la demanda no pueden ser negativas."}), 400

        if sum(map(float, oferta)) <= 0 or sum(map(float, demanda)) <= 0:
            return jsonify({"error": "La oferta total y la demanda total deben ser mayores a 0."}), 400

        costos_b, oferta_b, demanda_b, origenes, destinos, mensaje_balance = balancear_transporte(
            costos, oferta, demanda
        )

        resultados = []
        if metodo in ("noroeste", "todos"):
            resultados.append(metodo_esquina_noroeste(costos_b, oferta_b, demanda_b))
        if metodo in ("minimo_costo", "todos"):
            resultados.append(metodo_minimo_costo(costos_b, oferta_b, demanda_b))
        if metodo in ("vogel", "todos"):
            resultados.append(metodo_vogel(costos_b, oferta_b, demanda_b))
        if metodo in ("optimo", "todos"):
            resultados.append(metodo_optimo_scipy(costos_b, oferta_b, demanda_b))

        return jsonify({
            "origenes": origenes,
            "destinos": destinos,
            "costos_balanceados": limpiar_matriz(costos_b),
            "oferta_balanceada": [limpiar_numero(x) for x in oferta_b],
            "demanda_balanceada": [limpiar_numero(x) for x in demanda_b],
            "mensaje_balance": mensaje_balance,
            "resultados": resultados,
        })
    except Exception as e:
        return jsonify({"error": f"Error al procesar los datos: {str(e)}"}), 400


@app.route("/api/asignacion", methods=["POST"])
def resolver_asignacion():
    try:
        datos = request.get_json()
        matriz = np.array(datos.get("costos", []), dtype=float)
        objetivo = datos.get("objetivo", "minimizar")

        if matriz.size == 0:
            return jsonify({"error": "Debes ingresar la matriz de costos/tiempos."}), 400

        matriz_trabajo = -matriz if objetivo == "maximizar" else matriz
        filas_idx, cols_idx = linear_sum_assignment(matriz_trabajo)

        asignaciones = []
        costo_total = 0.0
        matriz_binaria = np.zeros_like(matriz, dtype=int)

        for r, c in zip(filas_idx, cols_idx):
            valor = float(matriz[r][c])
            costo_total += valor
            matriz_binaria[r][c] = 1
            asignaciones.append({
                "recurso": f"Recurso {r + 1}",
                "tarea": f"Tarea {c + 1}",
                "costo": limpiar_numero(valor),
            })

        return jsonify({
            "nombre": f"Método Húngaro ({'Maximización' if objetivo == 'maximizar' else 'Minimización'})",
            "asignaciones": asignaciones,
            "matriz_binaria": matriz_binaria.tolist(),
            "costo_total": limpiar_numero(costo_total),
        })
    except Exception as e:
        return jsonify({"error": f"Error en el modelo de asignación: {str(e)}"}), 400


if __name__ == "__main__":
    app.run(debug=True)