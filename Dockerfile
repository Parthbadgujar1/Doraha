FROM node:24-bookworm-slim AS verify
WORKDIR /app
COPY package*.json *.js ./
COPY public ./public
COPY scripts/smoke.js ./scripts/smoke.js
RUN npm run verify

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=verify /app/package.json /app/server.js /app/api.js /app/ai.js /app/mail.js ./
COPY --from=verify /app/public ./public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.js"]
