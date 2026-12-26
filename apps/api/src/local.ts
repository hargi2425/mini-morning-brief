import app, { env } from './index';

app.listen(env.PORT, () => console.log(`API listening on port ${env.PORT}`));
