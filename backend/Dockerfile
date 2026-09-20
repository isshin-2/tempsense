FROM node:22-alpine

WORKDIR /app

# Copy application files (includes pre-installed backend/node_modules and pre-built frontend/dist)
COPY . .

WORKDIR /app/backend
EXPOSE 3001
EXPOSE 1024

ENV PORT=3001
ENV TCP_PORT=1024
ENV DB_HOST=db
ENV DB_PORT=5432
ENV DB_NAME=tempsense
ENV DB_USER=postgres
ENV DB_PASS=postgres
ENV NODE_ENV=production

CMD ["node", "server.js"]

