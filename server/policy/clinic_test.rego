package clinic_test
import rego.v1
import data.clinic.decision
valid := {"qualityRx":1,"rx":1,"qualityMaterial":1,"material":1,"workRx":1,"workMaterial":1,"engine":1,"policy":1,"version":2,"paymentReview":false,"accepted":true,"allocated":true,"clinical":true,"work":true,"quality":true,"paid":20,"total":20,"released":false}
test_valid if { decision.allow with input as valid }
test_stale_version if { not decision with input as object.union(valid,{"rx":2}) }
test_stale if { not decision with input as object.union(valid,{"clinical":false}) }
test_unpaid if { not decision with input as object.union(valid,{"paid":10}) }
test_pending_review if { not decision with input as object.union(valid,{"paymentReview":true}) }
