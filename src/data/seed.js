'use strict';

/**
 * Deterministic seed data. Loaded once when the datastore boots so the API
 * always exposes meaningful content, even on a cold start.
 */

const authors = [
  {
    name: 'Javier Montero',
    email: 'javier.montero@hybridge.education',
    bio: 'Backend & DevOps student at Hybridge Education. Builds APIs that ship.',
  },
  {
    name: 'Ada Lovelace',
    email: 'ada.lovelace@hybridge.education',
    bio: 'Writes about algorithms, computation and the origins of programming.',
  },
  {
    name: 'Grace Hopper',
    email: 'grace.hopper@hybridge.education',
    bio: 'Compilers, debugging folklore and the discipline of shipping software.',
  },
];

/** Posts reference authors by their 1-based index in the array above. */
const posts = [
  {
    authorIndex: 0,
    title: 'Desplegando tu primera API en producción',
    content:
      'Del `npm init` al health check verde: build, variables de entorno, puerto dinámico y verificación real contra producción.',
    tags: ['devops', 'deploy', 'nodejs'],
    published: true,
  },
  {
    authorIndex: 0,
    title: 'Arquitectura modular en Express',
    content:
      'Routes, controllers y services: por qué separar responsabilidades hace que una API sobreviva a su segundo mes de vida.',
    tags: ['express', 'arquitectura', 'backend'],
    published: true,
  },
  {
    authorIndex: 1,
    title: 'La nota G y el primer algoritmo',
    content:
      'Una lectura moderna de las notas de Ada Lovelace sobre la máquina analítica y su vigencia en el diseño de software.',
    tags: ['historia', 'algoritmos'],
    published: true,
  },
  {
    authorIndex: 2,
    title: 'Debugging: del primer bug real a los observability stacks',
    content:
      'Logs razonables, trazas y métricas. Cómo pasar de "funciona en mi máquina" a "funciona y lo puedo demostrar".',
    tags: ['debugging', 'observability', 'devops'],
    published: false,
  },
];

module.exports = { authors, posts };
