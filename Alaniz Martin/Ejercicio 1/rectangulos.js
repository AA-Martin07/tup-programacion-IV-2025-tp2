import express from 'express'
import { db } from './db.js'
import { body, param, validationResult } from 'express-validator'

const router = express.Router()

const validarId = param('id')
  .isInt({min: 1}).withMessage('El id debe ser un entero mayor a 0')
  .notEmpty().withMessage('El id es obligatorio')
const validarRectangulo = [
  body("base").notEmpty().isFloat({min: 0}).isNumeric().toFloat(),
  body("altura").notEmpty().isFloat({min: 0}).isNumeric().toFloat(),
  body("perimetro").optional().isFloat({min: 0}),
  body("superficie").optional().isFloat({min: 0}),
]

const verificarValidaciones = (req, res, next) => {
  const validacion = validationResult(req);
  if (!validacion.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Falla de validacion",
      errores: validacion.array(),
    });
  }
  next();
};
// Obtener todos los rectángulos
router.get('/', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM rectangulos')
  if(rows.length === 0){
    return res.status(404).json({success: false, message: 'No se encontraron rectángulos'})
  }
  res.json({success: true, data: rows})
})
// Obtener un rectángulo por ID
router.get('/:id', validarId, verificarValidaciones, async(req, res) => {
  const id = Number(req.params.id)
  const [rows] = await db.execute('SELECT * FROM rectangulos WHERE id = ?', [id])
  if(rows.length === 0){
    return res.status(404).json({success: false, message: 'No se encontró el rectángulo'})
  }
  res.json({success: true, data: rows})
})
// Actualizar un rectángulo por ID
router.put('/:id', validarId, validarRectangulo, verificarValidaciones, async (req, res) => {
  const id = Number(req.params.id)
  const { base, altura} = req.body
  const perimetro = 2 * (base + altura)
  const superficie = base * altura
  
  const [result] = await db.execute('UPDATE rectangulos SET base = ?, altura = ?, perimetro = ?, superficie = ? WHERE id = ?', [base, altura, perimetro, superficie, id])

  if (result.affectedRows === 0) {
    res.status(404).json({success: false, message: 'No se encontró el rectángulo'})
  }
  const currentRectangulo = {
    id,
    base,
    altura,
    perimetro,
    superficie
  }
  res.json({success: true, data: result, currentRectangulo: currentRectangulo})
})
// Eliminar un rectángulo por ID
router.delete('/:id', validarId, verificarValidaciones, async(req, res) => {
  const id = Number(req.params.id)
  const [result] = await db.execute('DELETE FROM rectangulos WHERE id = ?', [id])
  if (result.affectedRows === 0) {
    return res.status(404).json({success: false, message: 'No se encontró el rectángulo'})
  }
  res.json({success: true, data: result, message: 'Rectángulo eliminado'})

})
// Crear un nuevo rectángulo
router.post('/', validarRectangulo, verificarValidaciones, async (req, res) => {
  const { base, altura } = req.body
  const perimetro = 2 * (base + altura)
  const superficie = base * altura

  const [result] = await db.execute('INSERT INTO rectangulos (base, altura, perimetro, superficie) VALUES (?,?,?,?)',[base, altura, perimetro, superficie])
  const newRectangulo = {
    id: result.insertId,
    base,
    altura,
    perimetro,
    superficie
  }
  res.json({success: true, data: result, newRectangulo: newRectangulo})

})

export default router