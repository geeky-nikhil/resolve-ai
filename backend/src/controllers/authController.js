import { registerUser } from '../services/authService.js';
import { loginUser } from '../services/loginService.js';

export async function register(req, res) {
  const result = await registerUser(res.locals.body);

  res.status(201).json({
    message: 'Registration successful',
    ...result
  });
}

export async function login(req, res) {
  const result = await loginUser(res.locals.body);

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    message: 'Login successful',
    ...result
  });
}
