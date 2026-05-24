FROM node:20-bullseye
WORKDIR /app/
COPY package.json        package-lock.json   tsconfig.json ./
RUN npm install
COPY . .

EXPOSE 3006
CMD ["npm", "run", "dev"]