const { URLSearchParams } = require('url');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const items = req.body.items;

    // Construir params para la API REST Stripe (form-urlencoded)
    const params = new URLSearchParams();
    params.append('payment_method_types[]', 'card');
    params.append('mode', 'payment');

    items.forEach((item, i) => {
      params.append(`line_items[${i}][price_data][currency]`, 'usd');
      params.append(`line_items[${i}][price_data][product_data][name]`, item.name);
      params.append(`line_items[${i}][price_data][unit_amount]`, (item.price * 100).toString());
      params.append(`line_items[${i}][quantity]`, item.quantity.toString());
    });

    params.append('success_url', `${req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}`);
    params.append('cancel_url', `${req.headers.origin}/cancel`);

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    const session = await response.json();

    if (!response.ok) {
      throw new Error(session.error.message || 'Stripe API error');
    }

    res.status(200).json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
