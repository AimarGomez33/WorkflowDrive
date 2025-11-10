import http from 'k6/http';
import { sleep } from 'k6';

export let options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '20s', target: 30 },
    { duration: '20s', target: 0 },
  ],
};

export default function () {
  http.get('https://ae800b55d366.ngrok-free.app/healthz');
  sleep(1);
}
