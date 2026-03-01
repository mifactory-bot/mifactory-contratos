const crypto = require('crypto');
const nodemailer = require('nodemailer');

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

module.exports = async function handler(req, res) {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.rawBody || req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    try {
      const email = session.customer_details.email;
      if (!email) throw new Error('No email found in session');

      const mailOptions = {
        from: `"Mi Tienda" <${process.env.SMTP_USER}>`,
        to: email,
        subject: 'Gracias por tu compra - Descarga tu paquete de contratos',
        text: `Gracias por tu compra. Puedes descargar tu paquete de contratos aquí: ${process.env.PRODUCT_URL}`,
        html: `<p>Gracias por tu compra.</p><p>Puedes descargar tu paquete de contratos aquí: <a href="${process.env.PRODUCT_URL}">Descargar Contratos</a></p>`
      };

      await transporter.sendMail(mailOptions);
      console.log('Email enviado a', email);
    } catch (mailErr) {
      console.error('Error enviando email:', mailErr);
    }
  }

  res.json({received: true});
};
