export type RiskBand = "low" | "moderate" | "high" | "critical";
export function calculateRiskScore(severity:number, likelihood:number):{score:number;level:RiskBand}{
 if(!Number.isInteger(severity)||severity<1||severity>5||!Number.isInteger(likelihood)||likelihood<1||likelihood>5)throw new Error("Severity and likelihood must be integers from 1 to 5");
 const score=severity*likelihood;
 return {score,level:score>=20?"critical":score>=12?"high":score>=6?"moderate":"low"};
}
