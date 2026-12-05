import {describe,expect,it} from "vitest";
import {calculateRiskScore} from "./risk-scoring.js";
describe("deterministic hazard risk scoring",()=>{it.each([[1,1,1,"low"],[2,2,4,"low"],[2,3,6,"moderate"],[3,4,12,"high"],[4,5,20,"critical"],[5,5,25,"critical"]] as const)("scores severity %i and likelihood %i", (severity,likelihood,score,level)=>{expect(calculateRiskScore(severity,likelihood)).toEqual({score,level});});it("rejects values outside the documented matrix",()=>{expect(()=>calculateRiskScore(0,3)).toThrow();expect(()=>calculateRiskScore(3,6)).toThrow();});});
