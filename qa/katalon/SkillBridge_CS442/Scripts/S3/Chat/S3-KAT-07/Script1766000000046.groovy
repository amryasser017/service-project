import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-07 - Open /messages signed out
// Technique: EP (protected route) | Data: /messages
// Expected: Redirect to /login?next=%2Fmessages
try {
	SB.open('/messages')
	SB.expectUrl('/login?next=%2Fmessages')
} finally {
	SB.close()
}
