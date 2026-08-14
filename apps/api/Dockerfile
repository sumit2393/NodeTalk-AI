FROM --platform=linux/amd64 node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install
RUN npm install --save-dev @types/multer @types/node

COPY . .

RUN npm run build

EXPOSE 3000

# Ye fix karo — /app/dist/app.js hona chahiye
CMD ["node", "dist/app.js"]