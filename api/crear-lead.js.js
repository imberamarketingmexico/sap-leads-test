// Archivo: api/crear-lead.js

export default async function handler(req, res) {
  // 1. Evitar problemas de CORS si luego separas el front del back
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Responder rápido si es una petición de pre-vuelo (CORS)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Solo aceptamos POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  // 2. Credenciales y URL de SAP
  const CPI_URL = "https://cloud-integration-test-rptuzxpq.it-cpi009-rt.cfapps.us20.hana.ondemand.com/http/manage-lead/create";
  const TOKEN = Buffer.from("sb-7040fa3a-807a-49d0-a413-e60da36369e4!b43302|it-rt-cloud-integration-testrptuzxpq!b34:4e94535c-a393-472b-81b9-bc871c257107$BGE-rghRuVK4st_0TXCiSuWBIqMuLZM_QzIWRCNmlo=").toString('base64');

  // 3. Extraemos lo que nos mandó el formulario HTML
  const { nombre, apellido, email, telefono, empresa } = req.body;

  // 4. Armamos el JSON con la estructura exacta que pide SAP
  const sapPayload = {
    "name": `Lead Web: ${empresa}`, // Título del Lead
    "internalStatus": "OPEN",
    "status": "1",
    "statusDescription": "Open",
    "source": "Z1",
    "startFrom": new Date().toISOString().split('T')[0], // Fecha de hoy
    "accountContactsStatus": "ALL_NEW",
    "account": {
      "firstLineName": empresa,
      "determinationMethod": "EXTERNAL_SOURCE",
      "address": {
        "cityName": "Por definir", // Puedes cambiarlo si pides la ciudad en el form
        "email": email,
        "phoneFormattedNumber": telefono
      }
    },
    "primaryContact": {
      "role": "591",
      "roleCategory": "59",
      "isPrimary": true,
      "determinationMethod": "EXTERNAL_SOURCE",
      "givenName": nombre,
      "familyName": apellido
    },
    "owner": {
      "displayId": "8000000011" // El ID de prueba
    }
  };

  try {
    // 5. Enviamos a SAP
    const sapResponse = await fetch(CPI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${TOKEN}`
      },
      body: JSON.stringify(sapPayload)
    });

    const data = await sapResponse.json();

    // 6. Devolvemos el resultado al HTML
    if (sapResponse.ok || sapResponse.status === 201) {
      return res.status(200).json({ success: true, lead: data });
    } else {
      console.error("SAP devolvió un error:", data);
      return res.status(sapResponse.status).json({ success: false, error: data });
    }

  } catch (error) {
    console.error("Error conectando con el servidor:", error);
    return res.status(500).json({ success: false, error: 'Falla interna del servidor' });
  }
}