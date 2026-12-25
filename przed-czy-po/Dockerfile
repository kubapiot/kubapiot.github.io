FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY serwer.mjs ./
COPY index.html app.js gra.js lacze.js lata.js styl.css utwory.js ./public/
COPY lib ./public/lib
USER node
EXPOSE 8080
CMD ["node", "serwer.mjs"]
