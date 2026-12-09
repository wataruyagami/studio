FROM node:22-alpine AS builder
WORKDIR /usr/src/app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
ENV NODE_ENV=production
WORKDIR /usr/src/app
COPY --from=builder /usr/src/app/.next/standalone ./
COPY --from=builder /usr/src/app/.next/static ./.next/static
COPY --from=builder /usr/src/app/public ./public
COPY --from=builder /usr/src/app/start.js ./start.js
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN chown -R node:node /usr/src/app
USER node
CMD ["node", "server.js"]
