import xmlrpc from 'xmlrpc';
import dotenv from 'dotenv';

// Cargar variables de entorno desde .env si no están presentes
dotenv.config();

export default async function handler(req, res) {
  // Configurar CORS para permitir que tu propio frontend llame a esta función
  res.setHeader('Access-Control-Allow-Credentials', true)
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  )

  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }

  try {
    const { barcode } = req.body;

    if (!barcode) {
        return res.status(400).json({ error: 'Barcode is required' });
    }

    // Cliente para autenticación
    const clientCommon = xmlrpc.createClient({
      url: 'https://china-prod.cloudpepper.site/xmlrpc/2/common'
    });

    // Leer variables de entorno
    const db = 'china-prod.cloudpepper.site'; // Odoo DB suele ser el mismo dominio o un nombre específico
    const username = process.env.ODOO_USER;
    const password = process.env.ODOO_APIKEY;

    if (!username || !password) {
        throw new Error('Server misconfiguration: Missing ODOO_USER or ODOO_APIKEY');
    }

    // 1. Autenticación
    const uid = await new Promise((resolve, reject) => {
      clientCommon.methodCall('authenticate', [
        db,
        username,
        password,
        {}
      ], (err, value) => {
        if (err) reject(err);
        else if (!value) reject(new Error('Authentication failed'));
        else resolve(value);
      });
    });

    // Cliente para objetos (modelos)
    const clientObject = xmlrpc.createClient({
      url: 'https://china-prod.cloudpepper.site/xmlrpc/2/object'
    });

    // 2. Buscar producto
    const rawProducts = await new Promise((resolve, reject) => {
      clientObject.methodCall('execute_kw', [
        db,
        uid,
        password,
        'product.product',
        'search_read',
        [[['barcode', '=', barcode]]], // Dominio de búsqueda
        { fields: ['display_name', 'list_price', 'barcode', 'qty_available', 'uom_id', 'company_id', 'currency_id'] } 
      ], (err, value) => {
        if (err) reject(err);
        else resolve(value);
      });
    });

    // 3. Filtrar productos: SOLO mostrar productos globales (sin compañía) o de CHINA
    const products = rawProducts.filter(p => {
        const isGlobal = !p.company_id; 
        if (isGlobal) return true;
        
        // Si tiene compañía, verificamos el nombre
        const companyName = Array.isArray(p.company_id) ? p.company_id[1].toUpperCase() : '';
        console.log(companyName)
        
        // WHITELIST: Solo permitimos que pase si dice "CHINA"
        return companyName.includes('CHINA');
    });

    res.status(200).json(products);

  } catch (error) {
    console.error('Odoo Error:', error);
    res.status(500).json({ error: error.message });
  }
}