import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-02 - Wrong password for an existing account
// Technique: EP invalid | Data: ahmed@skillbridge.dev / Wrong12345
// Expected: Alert 'Incorrect email or password'
try {
	SB.loginUI('ahmed@skillbridge.dev', 'Wrong12345')
	SB.expectText(SB.ERROR, 'Incorrect email or password')
} finally {
	SB.close()
}
