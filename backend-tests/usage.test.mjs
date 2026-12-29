import assert from "node:assert/strict";

import {
  emptyUsage,
  unsetUsageLimits,
  validateUsage,
  addUsage,
  checkUsage,
  utcUsageDay,
  nextUTCReset,
  tokenCostMicros,
  reservationExceeded,
} from "../supabase/functions/lumorama-ai/usageAccounting.ts";

import {
  runMetered,
  UsageProtectionError,
} from "../supabase/functions/lumorama-ai/usageLifecycle.ts";

let checks=0;

function eq(a,b){
  assert.equal(a,b);
  checks++;
}

function throws(fn){
  assert.throws(fn);
  checks++;
}

async function rejected(fn){
  await assert.rejects(fn,UsageProtectionError);
  checks++;
}

// Synthetic test quantities only.
// These are not production quotas or provider prices.

const limits={
  requests:5,
  tokens:1000,
  generations:2,
  imageAnalyses:3,
  spendingMicros:100,
  globalSpendingMicros:500
};

const reserve={
  requests:1,
  tokens:100,
  generations:0,
  imageAnalyses:0,
  spendingMicros:10
};

const snapshot={
  user:emptyUsage(),
  globalSpendingMicros:0
};

const unset=unsetUsageLimits();

for(const value of Object.values(unset)){
  eq(value,null);
}

eq(
  checkUsage(snapshot,reserve,unset),
  "CONFIGURATION_REQUIRED"
);

eq(
  checkUsage(snapshot,reserve,limits),
  "ALLOW"
);

for(const name of Object.keys(limits)){
  eq(
    checkUsage(snapshot,reserve,{
      ...limits,
      [name]:null
    }),
    "CONFIGURATION_REQUIRED"
  );
}

for(const name of Object.keys(limits)){
  eq(
    checkUsage(snapshot,reserve,{
      ...limits,
      [name]:-1
    }),
    "CONFIGURATION_REQUIRED"
  );
}

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),requests:5}},
    reserve,
    limits
  ),
  "REQUEST_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),tokens:901}},
    reserve,
    limits
  ),
  "TOKEN_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),tokens:900}},
    reserve,
    limits
  ),
  "ALLOW"
);

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),generations:2}},
    {...reserve,generations:1},
    limits
  ),
  "GENERATION_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),imageAnalyses:3}},
    {...reserve,imageAnalyses:1},
    limits
  ),
  "ANALYSIS_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,user:{...emptyUsage(),spendingMicros:91}},
    reserve,
    limits
  ),
  "USER_SPENDING_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,globalSpendingMicros:491},
    reserve,
    limits
  ),
  "PLATFORM_SPENDING_LIMIT"
);

eq(
  checkUsage(
    {...snapshot,globalSpendingMicros:490},
    reserve,
    limits
  ),
  "ALLOW"
);

eq(
  checkUsage(
    snapshot,
    {...reserve,spendingMicros:0},
    limits
  ),
  "CONFIGURATION_REQUIRED"
);

eq(
  checkUsage(
    snapshot,
    {...reserve,requests:0},
    limits
  ),
  "CONFIGURATION_REQUIRED"
);

for(const field of Object.keys(reserve)){
  for(const invalid of [-1,NaN,Infinity,1.2]){
    throws(()=>validateUsage({
      ...reserve,
      [field]:invalid
    }));
  }
}

throws(()=>addUsage(
  {...emptyUsage(),tokens:Number.MAX_SAFE_INTEGER},
  reserve
));

eq(
  addUsage(reserve,reserve).tokens,
  200
);

eq(
  utcUsageDay(new Date("2026-12-31T23:59:59.999Z")),
  "2026-12-31"
);

eq(
  nextUTCReset(new Date("2026-12-31T23:59:59.999Z")),
  "2027-01-01T00:00:00.000Z"
);

eq(
  nextUTCReset(new Date("2028-02-28T12:00:00Z")),
  "2028-02-29T00:00:00.000Z"
);

eq(
  nextUTCReset(new Date("2028-02-29T12:00:00Z")),
  "2028-03-01T00:00:00.000Z"
);

throws(()=>utcUsageDay(new Date(NaN)));
throws(()=>nextUTCReset(new Date(NaN)));

const pricing={
  inputMicrosPerMillion:1000000,
  outputMicrosPerMillion:2000000,
  otherMicrosPerMillion:3000000
};

eq(
  tokenCostMicros({
    inputTokens:10,
    outputTokens:5,
    totalTokens:17
  },pricing),
  26
);

eq(
  tokenCostMicros({
    inputTokens:1,
    outputTokens:0,
    totalTokens:1
  },{
    inputMicrosPerMillion:1,
    outputMicrosPerMillion:1,
    otherMicrosPerMillion:1
  }),
  1
);

throws(()=>tokenCostMicros({
  inputTokens:10,
  outputTokens:5,
  totalTokens:14
},pricing));

throws(()=>tokenCostMicros({
  inputTokens:10,
  outputTokens:5,
  totalTokens:15
},{
  ...pricing,
  inputMicrosPerMillion:0
}));

eq(
  reservationExceeded(
    reserve,
    {...reserve,tokens:99}
  ),
  false
);

eq(
  reservationExceeded(
    reserve,
    {...reserve,tokens:101}
  ),
  true
);

eq(
  reservationExceeded(
    reserve,
    {...reserve,spendingMicros:11}
  ),
  true
);

const reservation={
  userId:"11111111-1111-4111-8111-111111111111",
  requestId:"22222222-2222-4222-8222-222222222222",
  provider:"openai",
  model:"offline-test-model",
  maximum:reserve
};

let calls=0;
let settlements=0;

const ledger={
  async reserve(){
    return "RESERVED";
  },
  async settle(user,id,actual){
    settlements++;
    eq(user,reservation.userId);
    eq(id,reservation.requestId);
    eq(actual.requests,1);
    return "SETTLED";
  }
};

const result=await runMetered(
  ledger,
  reservation,
  async()=>{
    calls++;
    return {
      value:"validated-proposal",
      actual:{
        ...reserve,
        tokens:70,
        spendingMicros:7
      }
    };
  }
);

eq(result,"validated-proposal");
eq(calls,1);
eq(settlements,1);

for(const status of [
  "DUPLICATE",
  "DISABLED",
  "LIMIT_REACHED"
]){
  await rejected(()=>runMetered(
    {
      ...ledger,
      async reserve(){return status;}
    },
    reservation,
    async()=>{
      calls++;
      throw new Error("Must not execute");
    }
  ));
}

eq(calls,1);

await rejected(()=>runMetered(
  ledger,
  reservation,
  async()=>{
    throw new Error("Unknown provider outcome");
  }
));

eq(settlements,1);

await rejected(()=>runMetered(
  ledger,
  reservation,
  async()=>({
    value:"not-released",
    actual:{...reserve,tokens:101}
  })
));

eq(settlements,2);

await rejected(()=>runMetered(
  {
    ...ledger,
    async settle(){return "OVERRUN";}
  },
  reservation,
  async()=>({
    value:"not-released",
    actual:reserve
  })
));

await rejected(()=>runMetered(
  ledger,
  {
    ...reservation,
    maximum:{...reserve,spendingMicros:0}
  },
  async()=>{
    throw new Error("Must not execute");
  }
));

eq(calls,1);

console.log("Usage assertions passed:",checks);
console.log("Real database operations: 0");
console.log("Real provider operations: 0");
