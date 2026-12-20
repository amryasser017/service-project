import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-05 - Location of 81 characters
// Technique: BVA max+1 (81) | Data: 'L' x 81
// Expected: Error toast 'location: Too big ... <=80 characters'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.fill('#lo', 'L' * 81)
	SB.clickText('button', 'Save profile')
	SB.expectToast('error', '<=80 characters')
} finally {
	SB.close()
}
