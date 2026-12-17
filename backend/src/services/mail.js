import nodemailer from 'nodemailer';

const transport = nodemailer.createTransport({
  host: '127.0.0.1',
  port: 1025,
  secure: false,
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000
});

export const mail = {
  async send(email, code) {
    await transport.sendMail({
      from: 'ResolveAI <verification@resolveai.test>',
      to: email,
      subject: 'Verify your ResolveAI account',
      text: `Your verification code is ${code}. It expires in five minutes.`
    });
  }
};
