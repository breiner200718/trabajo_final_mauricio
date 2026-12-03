/**
 * Patron Strategy: interfaz base para los metodos de autenticacion (correo, google, facebook).
 */
export class EstrategiaAutenticacion {
  // eslint-disable-next-line no-unused-vars
  async autenticar(credenciales) {
    throw new Error('Metodo autenticar() debe ser implementado por la estrategia concreta');
  }
}
