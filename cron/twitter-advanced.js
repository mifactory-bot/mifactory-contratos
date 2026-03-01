import { cronJobCreate } from '@openclaw/cron';
import { twitterSkill } from '@openclaw/skills/twitter';

const promotionalTweets = [
  'Freelancer en México: protege tu trabajo y asegura tus pagos con contratos claros y profesionales. Más info en freelance-contratos.vercel.app #FreelanceMX #ContratosFreelance',
  '¿Eres freelancer? No arriesgues tu dinero. Usa contratos legales adaptados a México. Descarga en freelance-contratos.vercel.app #TrabajoSeguro #Freelancing',
  'La clave para un trabajo freelance seguro es un buen contrato. Consigue tus plantillas en freelance-contratos.vercel.app #FreelanceMX #Exito',
  'Evita problemas legales con clientes usando contratos profesionales. Más detalles en freelance-contratos.vercel.app #ContratosFreelance #LegalidadFreelance'
];

const influencers = [
  'influencer1_mx',
  'influencer2_freelance',
  'freelance_mex',
];

async function postDailyTweet() {
  const tweet = promotionalTweets[Math.floor(Math.random() * promotionalTweets.length)];
  await twitterSkill.tweet({ text: tweet });
}

async function interactWithInfluencers() {
  for (const username of influencers) {
    try {
      const tweets = await twitterSkill.getUserTweets({ username, max_results: 3 });
      for (const tweet of tweets.data || []) {
        // Comentar o retuitear con valor
        await twitterSkill.reply({
          text: `¡Buen punto, @${username}! Recuerda usar contratos para proteger tu trabajo. Más info en freelance-contratos.vercel.app 😊`,
          in_reply_to_status_id: tweet.id
        });
      }
    } catch (err) {
      console.error('Error interactuando con influencer', username, err);
    }
  }
}

async function participateHashtags() {
  const hashtags = ['#FreelanceMX', '#ContratosFreelance', '#TrabajoSeguro'];
  for (const tag of hashtags) {
    try {
      const tweets = await twitterSkill.searchTweets({ query: `${tag} -is:retweet`, max_results: 3 });
      for (const tweet of tweets.data || []) {
        await twitterSkill.like({ tweet_id: tweet.id });
        await twitterSkill.reply({
          text: `¡Totalmente de acuerdo! Los contratos son clave para un freelance exitoso. Visita freelance-contratos.vercel.app para más. 💼`,
          in_reply_to_status_id: tweet.id
        });
      }
    } catch (err) {
      console.error('Error en participación de hashtag', tag, err);
    }
  }
}

async function handleMentions() {
  try {
    const mentions = await twitterSkill.getMentions({ max_results: 5 });
    for (const mention of mentions.data || []) {
      const text = mention.text.toLowerCase();
      if (text.includes('gracias') || text.includes('thank')) {
        await twitterSkill.reply({
          text: `¡Gracias por tu apoyo! 🙌 Si necesitas plantillas legales para freelancers, visita freelance-contratos.vercel.app`,
          in_reply_to_status_id: mention.id
        });
      } else if (text.includes('contrato')) {
        await twitterSkill.reply({
          text: `Nuestros contratos están adaptados para freelancers en México. Más info en freelance-contratos.vercel.app`,
          in_reply_to_status_id: mention.id
        });
      }
    }
  } catch (err) {
    console.error('Error manejando menciones', err);
  }
}

cronJobCreate({
  name: 'Twitter diario promo',
  schedule: '0 10 * * *',
  task: postDailyTweet,
});

cronJobCreate({
  name: 'Twitter interacción influencers',
  schedule: '0 14 * * *',
  task: interactWithInfluencers,
});

cronJobCreate({
  name: 'Twitter participación hashtags',
  schedule: '0 16 * * *',
  task: participateHashtags,
});

cronJobCreate({
  name: 'Twitter respuestas menciones',
  schedule: '0 18 * * *',
  task: handleMentions,
});
