import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-06 - Unknown conversation id in the URL
// Technique: EP invalid | Data: /messages?c=cnv_doesnotexist
// Expected: Redirect back to /messages (no crash)
try {
	SB.loginAs(GlobalVariable.S3A_EMAIL, '/messages?c=cnv_doesnotexist')
	SB.expectUrlEndsWith('/messages')
} finally {
	SB.close()
}
