const test=require('node:test');const assert=require('node:assert/strict');const {positiveInteger,validateProductPayload,calculateTotal}=require('../src/domain');
test('positiveInteger accepts a positive integer',()=>assert.equal(positiveInteger('3'),3));
test('positiveInteger rejects zero and fractions',()=>{assert.throws(()=>positiveInteger(0),{status:400});assert.throws(()=>positiveInteger(1.5),{status:400});});
test('validateProductPayload normalizes and validates',()=>{const p=validateProductPayload({name:' Лампа ',price:'100.50',stock:'4',categoryId:'1'});assert.equal(p.name,'Лампа');assert.equal(p.price,100.5);assert.equal(p.stock,4);});
test('validateProductPayload rejects negative price',()=>assert.throws(()=>validateProductPayload({name:'X',price:-1,stock:0,categoryId:1}),{status:400}));
test('calculateTotal computes server-side sum',()=>assert.equal(calculateTotal([{price:100,quantity:2},{price:50,quantity:1}]),250));

test('validateProductPayload rejects a missing JSON object',()=>assert.throws(()=>validateProductPayload(null),{status:400}));
test('validateProductPayload rejects fractional stock',()=>assert.throws(()=>validateProductPayload({name:'X',price:10,stock:1.5,categoryId:1}),{status:400}));
test('validateProductPayload rejects an invalid category id',()=>assert.throws(()=>validateProductPayload({name:'X',price:10,stock:1,categoryId:0}),{status:400}));
