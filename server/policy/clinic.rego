package clinic
import rego.v1
current_work if { input.materialRequiresWork == false }
current_work if { input.workMaterial == input.material }
decision := {"allow": true, "version": input.version, "policy": input.policy, "engine": 1} if {
 input.engine == 1
 input.qualityRx == input.rx
 input.qualityMaterial == input.material
 input.workRx == input.rx
 current_work
 input.paymentReview == false
 input.accepted
 input.allocated
 input.clinical
 input.work
 input.quality
 input.paid == input.total
 input.total > 0
 input.released == false
 input.policy > 0
}