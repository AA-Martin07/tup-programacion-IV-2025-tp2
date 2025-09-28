import express from 'express'
import { query, body, param, validationResult } from 'express-validator'
import { db } from './db.js'

const router = express.Router();

const validarId = param('id')
  .isInt({ min: 1 }).withMessage('El id debe ser un entero mayor a 0');

const validarAlumno = [
  body("nombre")
    .trim()
    .notEmpty().withMessage("El nombre es obligatorio")
    .isString()
    .isLength({ min: 3, max: 100 }).withMessage('El nombre debe tener entre 3 y 100 caracteres')
    .isAlpha('es-ES', { ignore: ' ' }).withMessage('El nombre solo debe contener letras y espacios'),

  body("id_materia")
    .notEmpty().withMessage("La materia es obligatoria")
    .isInt({ min: 1 }).withMessage("El id_materia debe ser un número entero positivo")
    .custom(async (id_materia) => {
      const [rows] = await db.execute("SELECT id FROM materias WHERE id = ?", [id_materia]);
      if (rows.length === 0) {
        throw new Error("La materia no existe");
      }
      return true;
    }),

  body("nota1")
    .notEmpty().withMessage("La nota1 es obligatoria")
    .isFloat({ min: 0, max: 10 }).withMessage('La nota debe ser un número entre 0 y 10'),

  body("nota2")
    .notEmpty().withMessage("La nota2 es obligatoria")
    .isFloat({ min: 0, max: 10 }).withMessage('La nota debe ser un número entre 0 y 10'),

  body("nota3")
    .notEmpty().withMessage("La nota3 es obligatoria")
    .isFloat({ min: 0, max: 10 }).withMessage('La nota debe ser un número entre 0 y 10')
];

const validarParametros = [
  query('nombre')
    .optional()
    .trim()
    .isAlpha('es-ES', { ignore: " " }).withMessage("El nombre solo puede contener letras y espacios"),

  query('materia')
    .optional()
    .trim()
    .isAlpha('es-ES', { ignore: " " }).withMessage("La materia solo puede contener letras y espacios")
];

const verificarValidaciones = (req, res, next) => {
  const validacion = validationResult(req);
  if (!validacion.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Falla de validación",
      errores: validacion.array(),
    });
  }
  next();
};

router.get('/', validarParametros, verificarValidaciones, async (req, res) => {
  const filtros = [];
  const parametros = [];
  const { nombre, materia } = req.query;

  if (nombre) {
    filtros.push('a.nombre LIKE ?');
    parametros.push(`%${nombre}%`);
  }
  if (materia) {
    filtros.push('m.nombre_materia LIKE ?');
    parametros.push(`%${materia}%`);
  }

  let sql = `
    SELECT a.id_alumno, a.nombre, a.nota1, a.nota2, a.nota3, m.nombre_materia
    FROM alumnos a
    JOIN materias m ON a.id_materia = m.id
  `;

  if (filtros.length > 0) {
    sql += ' WHERE ' + filtros.join(' AND ');
  }
  
  const [rows] = await db.execute(sql, parametros);
  if (rows.length === 0) {
    return res.status(404).json({ success: false, message: 'No se encontraron alumnos o materias con ese nombre' });
  }
  res.json({ success: true, data: rows });
});

router.get('/:id', validarId, verificarValidaciones, async (req, res) => {
  const id = Number(req.params.id);
  const [rows] = await db.execute(`
    SELECT a.id_alumno, a.nombre, a.nota1, a.nota2, a.nota3, m.nombre_materia
    FROM alumnos a
    JOIN materias m ON a.id_materia = m.id
    WHERE a.id_alumno = ?;`, [id]);

  if (rows.length === 0) {
    return res.status(404).json({ success: false, message: 'El alumno no existe' });
  }

  res.json({ success: true, data: rows[0] });
});

router.post('/', validarAlumno, verificarValidaciones, async (req, res) => {
  const { nombre, id_materia, nota1, nota2, nota3 } = req.body;
  const [result] = await db.execute(
    `INSERT INTO alumnos (nombre, id_materia, nota1, nota2, nota3)
     VALUES (?, ?, ?, ?, ?)`,
    [nombre, id_materia, nota1, nota2, nota3]
  );
  res.status(201).json({success: true,data: result });
});

router.put('/:id', validarId, validarAlumno, verificarValidaciones, async (req, res) => {
  const id = Number(req.params.id);
  const { nombre, id_materia, nota1, nota2, nota3 } = req.body;
  const [result] = await db.execute(`
    UPDATE alumnos
    SET nombre = ?, id_materia = ?, nota1 = ?, nota2 = ?, nota3 = ?
    WHERE id_alumno = ?;`, [nombre, id_materia, nota1, nota2, nota3, id]);
    if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'El alumno no existe' });
    }
    res.json({ success: true, data: result });
});

router.delete('/:id', validarId, verificarValidaciones, async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await db.execute('DELETE FROM alumnos WHERE id_alumno = ?', [id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ success: false, message: 'El alumno no existe' });
  }
  res.json({ success: true, data: result });
});

export default router;
