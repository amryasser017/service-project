import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-05 - Password empty, email valid
// Technique: BVA 0 | Data: qa.s1@skillbridge.dev / ''
// Expected: Alert mentions 'password' (>=1 characters)
try {
	SB.loginUI(GlobalVariable.S1_EMAIL, '')
	SB.expectText(SB.ERROR, 'password')
} finally {
	SB.close()
}
