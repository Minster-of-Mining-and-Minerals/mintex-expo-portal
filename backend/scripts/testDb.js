const { Sequelize } = require('sequelize'); 
async function test() { 
  const pwds = ['root', 'postgres', 'admin', '1234', '123456', 'password', '', '12345', 'amigam']; 
  for (let p of pwds) { 
    try { 
      const s = new Sequelize(`postgres://postgres:${p}@localhost:5432/gemsdb`, {logging: false}); 
      await s.authenticate(); 
      console.log('SUCCESS PASSWORD:', p); 
      process.exit(0); 
    } catch(e) {} 
  } 
  console.log('ALL FAILED'); 
} 
test();
