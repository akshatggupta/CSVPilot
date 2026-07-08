FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .

# Ensure storage directories exist inside the container
RUN mkdir -p uploads outputs

EXPOSE 5000

ENV PORT=5000

CMD ["npm", "run", "dev"]
