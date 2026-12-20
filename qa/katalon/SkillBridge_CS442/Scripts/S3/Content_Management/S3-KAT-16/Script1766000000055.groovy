import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-16 - Summary of exactly 400 characters
// Technique: BVA max (400) | Data: 'S' x 400
// Expected: Published
try {
	SB.openExperienceForm()
	SB.fillExperience(['#s': 'S' * 400])
	SB.clickText('button', 'Publish experience')
	SB.expectToast('success', 'Your experience is published')
} finally {
	SB.close()
}
