// Supabase publishable keys are designed for browser use. Database access remains protected by RLS.
const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

window.MAMA_AUTH_CONFIG = localHost
  ? {
      environment: 'staging',
      url: 'https://wsgfpvajgxjypvmifukv.supabase.co',
      publishableKey: 'sb_publishable_ppqBUPMXNNUh6Q4r4rymCQ_2IBZkbFH',
    }
  : {
      environment: 'production',
      url: 'https://nvkbobgmrxkjttjvxddl.supabase.co',
      publishableKey: 'sb_publishable_d05cXpd-xcLgY9q_0-lVAA_LzLPiI5w',
    };
