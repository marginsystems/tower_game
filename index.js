const express = require('express')
const path = require('path')

const server = express()
const host = 'http://localhost:8082'
server.use(express.static(path.resolve(__dirname, './dist')))

server.listen(8082, () => {
  console.log(`server started at ${host}`)
})
