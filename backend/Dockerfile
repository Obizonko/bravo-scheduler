FROM node:20-alpine

# Структура образу повторює монорепо: app.js віддає статику з
# path.join(__dirname, '../../frontend'), тому бекенд має лежати
# саме в /app/backend, а фронтенд - у /app/frontend.
WORKDIR /app/backend

# Спершу лише маніфести - шар з npm ci перевикористовується,
# доки не змінився package-lock.json.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci

# Winston пише logs/*.log відносно cwd і не створює теку самостійно.
RUN mkdir -p logs

COPY backend/src ./src
COPY frontend /app/frontend

EXPOSE 3000

CMD ["node", "src/server.js"]
