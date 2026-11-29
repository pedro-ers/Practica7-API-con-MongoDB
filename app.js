// ============================================================
// Variables de entorno
// ============================================================
// Carga las claves de .env en process.env antes de leerlas.
require('dotenv').config()

// ============================================================
// Importación de Express y configuración del servidor
// ============================================================
const express = require('express')
const app = express()

// Middleware para interpretar cuerpos JSON.
// El JSON enviado por el cliente queda disponible en req.body.
app.use(express.json())

// ============================================================
// Conexión a MongoDB con Mongoose
// ============================================================
// mongoose.connect() devuelve una Promise: .then() se ejecuta si la
// conexión se establece y .catch() si falla. Por ahora las rutas no
// usan la base de datos; solo se comprueba que la conexión funciona.
const mongoose = require('mongoose')
const MONGODB_URI = process.env.MONGODB_URI
const Producto = require('./models/Producto')

// Sanitiza cualquier texto antes de imprimirlo para no exponer credenciales.
const ocultarDatos = texto => String(texto || '')
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@[^\s]+/gi, '[URI_OCULTA]')
    .replace(/mongodb(\+srv)?:\/\/\S+/gi, '[URI_OCULTA]')
    .replace(/[A-Za-z0-9.-]+\.mongodb\.net/gi, '[HOST_OCULTO]')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '[IP_OCULTA]')

if (!MONGODB_URI) {
    console.error('Error: MONGODB_URI no está definida en .env')
} else {
    mongoose.connect(MONGODB_URI)
        .then(() => console.log('Conexión a MongoDB establecida correctamente'))
        .catch(error => {
            console.error('Error al conectar con MongoDB:', error.name || 'desconocido')
            console.error('  code:', error.code || '(undefined)')
            console.error('  syscall:', error.syscall || '(undefined)')
            console.error('  message:', ocultarDatos(error.message))
            if (error.cause) {
                console.error('  cause.name:', error.cause.name || '(undefined)')
                console.error('  cause.code:', error.cause.code || '(undefined)')
                console.error('  cause.syscall:', error.cause.syscall || '(undefined)')
            }
            console.error('Revisa MONGODB_URI en .env y el acceso en Atlas (IP permitida y credenciales).')
        })
}

// ============================================================
// Función auxiliar de validación
// ============================================================
// Devuelve true cuando un campo no fue enviado o llegó vacío.
// Se utiliza en POST y PUT para comprobar los campos obligatorios.
const esVacio = valor => valor === undefined || valor === null || valor === ''

// ============================================================
// GET /productos - Listar todos los productos
// ============================================================
app.get('/productos', async (req, res) => {
    try {
        // find() sin filtros devuelve todos los documentos de la colección.
        const listaProductos = await Producto.find()
        res.status(200).json(listaProductos)
    } catch (error) {
        console.error('Error al listar productos:', ocultarDatos(error.message))
        res.status(500).json({ mensaje: 'Error interno del servidor' })
    }
})

// ============================================================
// GET /productos/:id - Buscar un producto por ID
// ============================================================
app.get('/productos/:id', async (req, res) => {
    const { id } = req.params

    // Los _id de MongoDB son ObjectId de 24 caracteres hexadecimales.
    // Si el formato no es válido, respondemos 400 antes de consultar.
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ mensaje: 'ID no válido' })
    }

    try {
        const producto = await Producto.findById(id)

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' })
        }

        res.status(200).json(producto)
    } catch (error) {
        console.error('Error al buscar producto:', ocultarDatos(error.message))
        res.status(500).json({ mensaje: 'Error interno del servidor' })
    }
})

// ============================================================
// POST /productos - Crear un producto
// ============================================================
app.post('/productos', async (req, res) => {
    const { nombre, descripcion, precio } = req.body || {}

    if (esVacio(nombre) || esVacio(descripcion) || esVacio(precio)) {
        return res.status(400).json({
            mensaje: 'Los campos nombre, descripcion y precio son obligatorios'
        })
    }

    const precioNumerico = parseFloat(precio)

    if (Number.isNaN(precioNumerico)) {
        return res.status(400).json({ mensaje: 'El precio debe ser un número válido' })
    }

    try {
        // create() guarda el documento y aplica las validaciones del esquema.
        const producto = await Producto.create({ nombre, descripcion, precio: precioNumerico })
        res.status(201).json(producto)
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ mensaje: ocultarDatos(error.message) })
        }
        console.error('Error al crear producto:', ocultarDatos(error.message))
        res.status(500).json({ mensaje: 'Error interno del servidor' })
    }
})

// ============================================================
// PUT /productos/:id - Actualizar un producto
// ============================================================
app.put('/productos/:id', async (req, res) => {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ mensaje: 'ID no válido' })
    }

    const { nombre, descripcion, precio } = req.body || {}

    if (esVacio(nombre) || esVacio(descripcion) || esVacio(precio)) {
        return res.status(400).json({
            mensaje: 'Los campos nombre, descripcion y precio son obligatorios'
        })
    }

    const precioNumerico = parseFloat(precio)

    if (Number.isNaN(precioNumerico)) {
        return res.status(400).json({ mensaje: 'El precio debe ser un número válido' })
    }

    try {
        // new: true devuelve el documento ya actualizado.
        // runValidators: true aplica las reglas del esquema también al actualizar.
        const producto = await Producto.findByIdAndUpdate(
            id,
            { nombre, descripcion, precio: precioNumerico },
            { new: true, runValidators: true }
        )

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' })
        }

        res.status(200).json(producto)
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ mensaje: ocultarDatos(error.message) })
        }
        console.error('Error al actualizar producto:', ocultarDatos(error.message))
        res.status(500).json({ mensaje: 'Error interno del servidor' })
    }
})

// ============================================================
// DELETE /productos/:id - Eliminar un producto
// ============================================================
app.delete('/productos/:id', async (req, res) => {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ mensaje: 'ID no válido' })
    }

    try {
        // findByIdAndDelete devuelve el documento eliminado o null.
        const producto = await Producto.findByIdAndDelete(id)

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' })
        }

        res.status(200).json({
            mensaje: 'Producto eliminado',
            producto
        })
    } catch (error) {
        console.error('Error al eliminar producto:', ocultarDatos(error.message))
        res.status(500).json({ mensaje: 'Error interno del servidor' })
    }
})

// ============================================================
// Inicio del servidor
// ============================================================
app.listen(3000, () => {
    console.log('Servidor corriendo en http://localhost:3000')
})
