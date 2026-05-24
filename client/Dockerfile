FROM node:20
WORKDIR /app
COPY package*.json ./
RUN npm install
RUN npm install -g vite
RUN npm install react react-dom
RUN npm install --save-dev @types/react @types/react-dom
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]