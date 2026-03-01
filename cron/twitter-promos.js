import { cronJobCreate } from '@openclaw/cron';
import { twitterSkill } from '@openclaw/skills/twitter';

const tweets = [
  'Freelancer en México: protege tu trabajo y asegura tus pagos con contratos claros y profesionales. Descubre más en freelance-contratos.vercel.app',
  '¿Eres freelancer? No arriesgues tu dinero. Usa contratos legales adaptados a México. Más info en freelance-contratos.vercel.app',
  'La clave para un trabajo freelance seguro es un buen contrato. Descarga plantillas adaptadas para México en freelance-contratos.vercel.app',
  'Evita malentendidos y protege tu relación con clientes con contratos profesionales. Más detalles en freelance-contratos.vercel.app',
];

cronJobCreate({
  name: 'Twitter promo diaria',
  schedule: '0 10 * * *',
  task: async () => {
    const tweet = tweets[Math.floor(Math.random() * tweets.length)];
    await twitterSkill.tweet({ text: tweet });
  },
});
