// Práctica 7 - Modelo de producto con Mongoose

const mongoose = require('mongoose')

// El esquema define la forma de cada documento de la colección.
const productoSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    descripcion: {
        type: String,
        required: true
    },
    precio: {
        type: Number,
        required: true,
        min: [0, 'El precio no puede ser negativo']
    }
})

// mongoose.model() crea el modelo. Mongoose pluraliza el nombre,
// por lo que la colección en MongoDB se llamará "productos".
const Producto = mongoose.model('Producto', productoSchema)

module.exports = Producto
