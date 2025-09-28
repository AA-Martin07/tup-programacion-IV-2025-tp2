import express from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { db } from './db.js';

const router = express.Router();

const validarId = param('id')
  .isInt({min: 1}).withMessage('El id debe ser un entero mayor a 0')
  .notEmpty().withMessage('El id es obligatorio');


const validarTareas = [
  body("tarea")
  .notEmpty()
  .isString()
  .isAlpha('es-ES',{ignore: ' '}).withMessage('La tarea solo debe contener letras y espacios')
  .isLength({min: 5, max: 100}).withMessage('La tarea debe tener entre 5 y 100 caracteres')
  .custom(async (value) => {
        const [rows] = await db.execute(
          'SELECT * FROM tareas WHERE tarea = ?', 
          [value]
        )
        if (rows.length > 0) {
          throw new Error('La tarea ya existe')
        }
        return true
      })
  .trim(),
  body("tarea_completada")
  .trim()
  .notEmpty()
  .isBoolean().withMessage('El estado de la tarea debe ser true o false')
  .isIn(['true', 'false', true, false]).withMessage('El estado de la tarea debe ser true o false')
  .toBoolean()

]

const validarParametros = [
    query('estadoTareas').isIn(["true", "false"]).withMessage('El valor debe ser true o false').optional()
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

router.get('/', validarParametros, verificarValidaciones, async (req, res) => {
    const filtros = [];
    const parametros = [];
    const {estadoTareas} = req.query;

    if (estadoTareas === true || estadoTareas === "true") {
        filtros.push('tarea_completada = ?');
        parametros.push(1);
    }
    if (estadoTareas === false || estadoTareas === "false") {
        filtros.push('tarea_completada = ?');
        parametros.push(0);
    }

    let sql = 'SELECT * FROM tareas';
    if (filtros.length > 0) {
        sql += ' WHERE ' + filtros.join(' AND ');
    }
    const [rows] = await db.execute(sql, parametros);
    const tareas = rows.map(row => ({
        ...row,
        tarea_completada: Boolean(row.tarea_completada),
    }));
      if (tareas.length === 0) {
        return res.status(404).json({success: false, message: 'No se encontraron tareas'});
      }
    res.json({success: true, data: tareas});
});

router.get('/:id', validarId, verificarValidaciones, async (req, res) => {
    const id = req.params.id;
    const [rows] = await db.execute('SELECT * FROM tareas WHERE id = ?', [id]);

    const tarea = {
        ...rows[0],
        tarea_completada: Boolean(rows[0].tarea_completada),
    };
    if (tarea.length === 0) {
        return res.status(404).json({success: false, message: 'La tarea no existe'});
    }
    res.json({success: true, data: tarea});
});

router.post('/', validarTareas, verificarValidaciones, async (req, res) => {
    const {tarea, tarea_completada} = req.body;
    const [result] = await db.execute('INSERT INTO tareas (tarea, tarea_completada) VALUES (?, ?)', [tarea, tarea_completada]);
    res.json({success: true, data: result});
});

router.put('/:id', validarId, validarTareas, verificarValidaciones, async (req, res) => {
    const id = Number(req.params.id);
    const {tarea, tarea_completada} = req.body;
    const [result] = await db.execute('UPDATE tareas SET tarea = ?, tarea_completada = ? WHERE id = ?', [tarea, tarea_completada, id]);
  res.json({success: true, data: result});
});

router.delete('/:id', validarId, verificarValidaciones, async (req, res) => {
    const id = req.params.id;
    const [result] = await db.execute('DELETE FROM tareas WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        return res.status(404).json({success: false, message: 'La tarea no existe'});
    }
    res.json({success: true, data: result});

});


export default router;