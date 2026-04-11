const Anthropic = require("@anthropic-ai/sdk");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Precios por tipo de contrato (en centavos)
const PRECIOS = {
  servicios_generales: 500,   // $5
  desarrollo_software: 1000,  // $10
  diseno_creativo: 800,       // $8
  consultoria: 1500,          // $15
  marketing_contenido: 700,   // $7
  legal_avanzado: 2000,       // $20
};

// Herramientas MCP que expone este servidor
const TOOLS = [
  {
    name: "generar_contrato",
    description:
      "Genera un contrato freelance personalizado con IA y lo cobra via Stripe. " +
      "Retorna el contrato completo en texto listo para usar.",
    inputSchema: {
      type: "object",
      properties: {
        tipo: {
          type: "string",
          enum: Object.keys(PRECIOS),
          description: "Tipo de contrato freelance a generar",
        },
        pais: {
          type: "string",
          description: "País de jurisdicción del contrato (ej: México, España, Colombia)",
        },
        nombre_cliente: {
          type: "string",
          description: "Nombre completo o razón social del cliente",
        },
        nombre_freelancer: {
          type: "string",
          description: "Nombre completo del freelancer",
        },
        descripcion_servicio: {
          type: "string",
          description: "Descripción detallada del servicio a prestar",
        },
        monto: {
          type: "number",
          description: "Monto total del proyecto en USD",
        },
        duracion: {
          type: "string",
          description: "Duración estimada del proyecto (ej: 3 meses, 6 semanas)",
        },
        payment_method_id: {
          type: "string",
          description:
            "ID del método de pago Stripe (pm_xxx) para cobrar la generación del contrato",
        },
      },
      required: [
        "tipo",
        "pais",
        "nombre_cliente",
        "nombre_freelancer",
        "descripcion_servicio",
        "monto",
        "duracion",
        "payment_method_id",
      ],
    },
  },
  {
    name: "listar_tipos",
    description: "Lista los tipos de contratos disponibles y sus precios de generación.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
];

// Genera el contrato con Claude
async function generarContratoConClaude(params) {
  const { tipo, pais, nombre_cliente, nombre_freelancer, descripcion_servicio, monto, duracion } =
    params;

  const prompt = `Eres un abogado experto en contratos de trabajo freelance en ${pais}.

Genera un contrato freelance COMPLETO y PROFESIONAL con los siguientes datos:

- Tipo de contrato: ${tipo.replace(/_/g, " ")}
- País/Jurisdicción: ${pais}
- Cliente: ${nombre_cliente}
- Freelancer: ${nombre_freelancer}
- Servicio: ${descripcion_servicio}
- Monto total: $${monto} USD
- Duración: ${duracion}
- Fecha: ${new Date().toLocaleDateString("es-ES")}

El contrato debe incluir:
1. Encabezado con datos de las partes
2. Objeto del contrato
3. Alcance del trabajo y entregables
4. Plazos y cronograma
5. Forma de pago y condiciones
6. Derechos de propiedad intelectual
7. Confidencialidad
8. Causas de terminación
9. Resolución de disputas según leyes de ${pais}
10. Firmas

Usa lenguaje legal apropiado para ${pais}. El contrato debe ser válido y ejecutable.`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4000,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].text;
}

// Cobra via Stripe Payment Intents (compatible con agentes)
async function cobrarConStripe(payment_method_id, tipo) {
  const amount = PRECIOS[tipo];

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: "usd",
    payment_method: payment_method_id,
    confirm: true,
    automatic_payment_methods: {
      enabled: true,
      allow_redirects: "never", // crítico para agentes — sin redirects
    },
    description: `Contrato freelance: ${tipo.replace(/_/g, " ")}`,
  });

  if (paymentIntent.status !== "succeeded") {
    throw new Error(`Pago no completado. Status: ${paymentIntent.status}`);
  }

  return {
    payment_intent_id: paymentIntent.id,
    amount_charged: amount / 100,
    currency: "usd",
  };
}

// Handler principal MCP
module.exports = async function handler(req, res) {
  // CORS para clientes MCP
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();

  // GET / — info del servidor MCP
  if (req.method === "GET") {
    return res.status(200).json({
      name: "mifactory-contratos",
      version: "2.0.0",
      description: "Genera contratos freelance con IA para cualquier país. Pay-per-use.",
      tools: TOOLS,
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { method, params, id } = req.body;

  // Protocolo JSON-RPC que usa MCP
  try {
    // Inicialización del cliente MCP
    if (method === "initialize") {
      return res.status(200).json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "mifactory-contratos", version: "2.0.0" },
        },
      });
    }

    // Lista de herramientas disponibles
    if (method === "tools/list") {
      return res.status(200).json({
        jsonrpc: "2.0",
        id,
        result: { tools: TOOLS },
      });
    }

    // Ejecución de herramienta
    if (method === "tools/call") {
      const { name, arguments: args } = params;

      if (name === "listar_tipos") {
        const lista = Object.entries(PRECIOS)
          .map(([tipo, cents]) => `- ${tipo.replace(/_/g, " ")}: $${cents / 100} USD`)
          .join("\n");

        return res.status(200).json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `Tipos de contratos disponibles:\n\n${lista}`,
              },
            ],
          },
        });
      }

      if (name === "generar_contrato") {
        // Validar tipo
        if (!PRECIOS[args.tipo]) {
          throw new Error(`Tipo de contrato inválido: ${args.tipo}`);
        }

        // 1. Cobrar primero
        const pago = await cobrarConStripe(args.payment_method_id, args.tipo);

        // 2. Generar contrato con Claude
        const contrato = await generarContratoConClaude(args);

        return res.status(200).json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: [
                  `✅ Pago procesado: $${pago.amount_charged} USD (ID: ${pago.payment_intent_id})`,
                  ``,
                  `📄 CONTRATO GENERADO:`,
                  ``,
                  contrato,
                ].join("\n"),
              },
            ],
          },
        });
      }

      throw new Error(`Herramienta desconocida: ${name}`);
    }

    return res.status(400).json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Método no encontrado: ${method}` },
    });
  } catch (err) {
    console.error("MCP Error:", err);
    return res.status(200).json({
      jsonrpc: "2.0",
      id,
      error: {
        code: -32000,
        message: err.message,
      },
    });
  }
};